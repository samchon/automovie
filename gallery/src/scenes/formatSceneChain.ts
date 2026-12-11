import { AutoMovieEngineScheduleCut, AutoMovieEngineText } from "@automovie/engine";

import { ArchetypeRegistry } from "../archetypes/ArchetypeRegistry";
import { playgroundAidWalkAction } from "../playground/package/playgroundAidWalkAction";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "./package/SceneArchetype";
import { sceneTrajectoryBuilder } from "./sceneTrajectoryBuilder";
import type { ISceneChainNames } from "./structures/ISceneChainNames";

/** Display the scene's template playings and its performance input. */
export function formatSceneChain(
  composition: IPlaygroundComposition,
  names: ISceneChainNames,
): string {
  const objects: readonly IPlaygroundComposition.IObject[] =
    composition.objects ?? [];
  const trajectories: readonly IPlaygroundComposition.IObject[] = objects.filter(
    (object: IPlaygroundComposition.IObject): boolean =>
      object.trajectory !== undefined || object.tow !== undefined,
  );
  const imports: Set<string> = new Set<string>(["AutoMovieMotionHumanChain"]);
  const body: string[] = [];
  const requiredParts: string[] = [];
  const aidTracks: Set<string> = new Set();
  let fitsWornRegion: boolean = false;
  function value(v: unknown): string {
    return indent(literal(v, imports), "  ");
  }
  const { calls, playing, templates, use } = actionSource(names.rows, imports, value);

  // The body of the performer a fitted costume piece is worn by.
  function wearer(subject: string): string {
    const found: IPlaygroundComposition.IPerformer | undefined =
      composition.performers.find(
        (p: IPlaygroundComposition.IPerformer): boolean => p.subject === subject,
      );
    return `bodies[${JSON.stringify(found?.body ?? subject)}]!`;
  }

  body.push(
    "// Each body id's motion body, prepared from the site's measures.",
    "declare const bodies: Record<string, IAutoMovieMotionHumanBody>;",
    "",
  );
  for (const o of objects) {
    const name: string = identifier(o.subject);
    const factory: ArchetypeRegistry.IFactory | undefined = ArchetypeRegistry.get(o.producer);
    const producer: string =
      factory?.expression ?? `archetypes.${o.producer}`;
    const key: string = names.frames.includes(o.producer)
      ? "frame"
      : names.formats.includes(o.producer)
        ? "format"
        : "kind";
    // A fitted piece is built to its wearer's measure, its subject its id.
    const made: string = options(o, key);
    const fitted: string = SceneArchetype.fits(o)
      ? `${made === "{}" ? "{ " : `${made.slice(0, -2)}, `}measure: ${wearer(o.worn.subject)}.measure, id: ${JSON.stringify(o.subject)} }`
      : made;
    const call: string = `${producer}(${fitted}${o.seed === undefined ? "" : `, ${JSON.stringify(o.seed)}`})`;
    if (factory?.validates === true)
      body.push(
        `const ${name}Admission = ${call};`,
        `if (!${name}Admission.success) return ${name}Admission;`,
        `const ${name} = ${name}Admission.value;`,
      );
    else body.push(`const ${name} = ${call};`);
    if (o.worn !== undefined && "contact" in o.worn && o.worn.contact !== undefined) {
      fitsWornRegion = true;
      const contact = o.worn.contact;
      body.push(
        `const ${name}Site = ${name}.affordance(${JSON.stringify(contact.site)}).frame;`,
        `const ${name}Region = ${wearer(o.worn.subject)}.surfaces.regions[${JSON.stringify(contact.region)}];`,
        `const ${name}Contact = archetypes.AutoMovieArchetypeFrame.facing(`,
        `  AutoMovieEngineVector3.add(${name}Region.point, ${value(o.worn.offset.position)}),`,
        `  AutoMovieEngineVector3.scale(${name}Region.normal, -1),`,
        `  AutoMovieEngineQuaternion.rotateVector(${value(o.worn.offset.rotation)}, archetypes.AutoMovieArchetypeFrame.axis(${name}Site, "x")),`,
        ");",
        `const ${name}Wear = AutoMovieEngineRigidTransform.prepareCompose({ position: ${name}Contact.translation, rotation: ${name}Contact.rotation })(`,
        `  AutoMovieEngineRigidTransform.inverse({ position: ${name}Site.translation, rotation: ${name}Site.rotation }),`,
        ");",
      );
    }
    body.push(
      o.rotation === undefined
        ? `const ${identifier(o.subject)}At = { at: { x: ${o.x}, y: ${o.y ?? 0}, z: ${o.z} }, yaw: ${o.yaw}${o.fixed === true ? ", fixed: true" : ""} };`
        : `const ${identifier(o.subject)}At = { position: { x: ${o.x}, y: ${o.y ?? 0}, z: ${o.z} }, rotation: ${literal(o.rotation, imports)}${o.fixed === true ? ", fixed: true" : ""} };`,
    );
    const aid = playgroundAidWalkAction(o, composition.performers);
    if (aid !== undefined) {
      aidTracks.add(o.subject);
      body.push(
        `const ${name}AidTrack = ${use("AutoMovieMotionHumanLocomotion.prepareAidTrack")}(${use("AutoMovieMotionHumanObject.prepareFrame")}()(${name}At), ${value(aid)});`,
      );
    }
  }
  // Each wearer's fitted pieces are bound together, one a slot, as the
  // playground binds them.
  const costumes: Map<string, string[]> = new Map();
  for (const o of objects)
    if (SceneArchetype.fits(o))
      costumes.set(o.worn.subject, [
        ...(costumes.get(o.worn.subject) ?? []),
        `${o.worn.slot}: ${identifier(o.subject)}`,
      ]);
  for (const [subject, pieces] of costumes) {
    const name = `${identifier(subject)}Costume`;
    body.push(
      `const ${name}Admission = archetypes.AutoMovieArchetypeArmour.assembleCostumeArmour({ subject: ${JSON.stringify(subject)}, body: ${wearer(subject)}, pieces: { ${pieces.join(", ")} } });`,
      `if (!${name}Admission.success) return ${name}Admission;`,
      `const ${name} = ${name}Admission.value;`,
    );
  }
  for (const object of trajectories) {
    const name: string = identifier(object.subject);
    if (object.tow !== undefined) {
      body.push(
        `// Use AutoMovieMotionVehicle.tow on ${identifier(object.tow.leader)}'s ${object.tow.site} site for the same film interval.`,
        `declare const ${name}Ride: archetypes.AutoMovieArchetypeRide.IRide<string, string>;`,
      );
      continue;
    }
    const { at, ...route } = object.trajectory!;
    const trajectory = {
      ...route,
      start: { x: object.x, z: object.z, heading: object.yaw },
    };
    const clock: string = typeof at === "number" || at === undefined
      ? String(at ?? 0)
      : `${name}StartTime`;
    if (typeof at === "object")
      body.push(
        `// Place ${value(at)} before constructing the trajectory.`,
        `declare const ${clock}: number;`,
      );
    const routeName: string = `${name}Trajectory`;
    body.push(
      `const ${routeName}: IAutoMovieMotionTrajectory.ITrajectory = { ...${value(trajectory)}, time: ${clock} };`,
    );
    const planner: string = sceneTrajectoryBuilder(object.producer);
    if (planner === "AutoMovieArchetypeRide.along")
      body.push(
        `const ${name}RideAdmission = archetypes.AutoMovieArchetypeRide.along(${name}, ${routeName});`,
        `if (!${name}RideAdmission.success) return ${name}RideAdmission;`,
        `const ${name}Ride = ${name}RideAdmission.value;`,
      );
    else body.push(
      `// Supply the posed model and instants from ${planner} for this trajectory.`,
      `declare const ${name}Ride: archetypes.AutoMovieArchetypeRide.IRide<string, string>;`,
    );
    if (object.joints === undefined) continue;
    body.push(
      `const ${name}Joints = ${value(object.joints)};`,
      `const ${name}State = (seconds: number) => ({`,
      `  ...${name}Ride.at(seconds).archetype.state,`,
      `  ...Object.fromEntries(Object.entries(${name}Joints).map(([joint, keys]) => {`,
      "    const later = keys.findIndex((key) => key.seconds > seconds);",
      "    if (later < 1) return [joint, (later === -1 ? keys.at(-1) : keys[0])!.value];",
      "    const a = keys[later - 1]!;",
      "    const b = keys[later]!;",
      "    return [joint, a.value + ((seconds - a.seconds) / (b.seconds - a.seconds)) * (b.value - a.value)];",
      "  })),",
      "});",
    );
  }

  // A native ride publishes its authored gait instants on the film clock.
  const hasCues: boolean =
    trajectories.length !== 0 || composition.cues !== undefined;
  if (hasCues) {
    body.push(
      "",
      `const cues: Record<string, NonNullable<IAutoMovieMotionHumanPerformance.IInput["cues"]>[string]> = ${value(
        Object.fromEntries(Object.entries(composition.cues ?? {}).map(([name, track]) => [
          name, track.map(({ name, seconds }) => ({ name, time: seconds })),
        ])),
      )};`,
    );
    for (const object of trajectories) {
      const name: string = identifier(object.subject);
      body.push(
        `const ${name}Gaits = ${name}Ride.instants`,
        '  .filter(({ label }) => label.startsWith("gait:"))',
        "  .map(({ label, time }) => ({ name: label, time }));",
        `if (${name}Gaits.length !== 0) cues[${JSON.stringify(`${object.subject}:gaits`)}] = ${name}Gaits;`,
      );
    }
  }
  if (objects.length !== 0) body.push("");

  for (const performer of composition.performers) {
    if (performer.actions.length === 0) continue;
    body.push(
      `// ${performer.subject}: body ${performer.body}, at (${performer.x}, ${performer.z}) m${performer.y === undefined ? "" : `, ${performer.y} m up`}, facing ${performer.yaw}°, ${performer.proficiency}`,
      `const ${identifier(performer.subject)} = AutoMovieMotionHumanChain.subject(${JSON.stringify(performer.subject)})`,
      ...calls(performer.actions, "  "),
    );
    body[body.length - 1] += ";";
    body.push("");
  }

  // The people's chains run at once and each mutual action follows them, as
  // the performance joins them: `with` the others, then `next` the mutuals.
  const acting: string[] = composition.performers
    .filter(
      (p: IPlaygroundComposition.IPerformer): boolean => p.actions.length !== 0,
    )
    .map((p: IPlaygroundComposition.IPerformer): string =>
      identifier(p.subject),
    );
  const mutuals: string[] = composition.mutuals.map((mutual, index) => {
    const parts = names.mutuals[index];
    if (parts == null) {
      const name: string = `mutualParts${index}`;
      requiredParts.push(
        `declare const ${name}: readonly AutoMovieMotionHumanChain.IPart[]; // ${JSON.stringify(mutual.name)}`,
      );
      return `AutoMovieMotionHumanChain.together(${name})`;
    }
    return `AutoMovieMotionHumanChain.together([
${parts.map(({ subject, act }) =>
  `  { chain: AutoMovieMotionHumanChain.subject(${JSON.stringify(subject)}), playing: ${indent(playing(act.name, act.params), "  ")} },`,
).join("\n")}
])`;
  });
  const people: string | undefined =
    acting.length === 0
      ? undefined
      : acting.length === 1
        ? acting[0]!
        : `${acting[0]}.with(${acting.slice(1).join(", ")})`;
  const head: string =
    people ?? mutuals[0] ?? 'AutoMovieMotionHumanChain.subject("a")';
  const rest: string[] = people === undefined ? mutuals.slice(1) : mutuals;
  body.push(
    rest.length === 0
      ? `const scene = ${head};`
      : `const scene = ${head}.next(\n  ${rest.map((m: string): string => indent(m, "  ")).join(",\n  ")},\n);`,
  );

  // Each placed archetype is a prop the actions name; one worn at the start
  // rides the wearer's bone until a hand draws it.
  if (objects.length !== 0) {
    imports.add("AutoMovieMotionHumanObject");
    body.push(
      "",
      "const props = [",
      ...objects.map((o: IPlaygroundComposition.IObject): string => {
        const name: string = identifier(o.subject);
        if (o.soft !== undefined)
          return `  AutoMovieMotionHumanObject.textile(${JSON.stringify(o.subject)}, ${name}, ${name}At, ${indent(literal(o.soft, imports), "  ")}),`;
        const state =
          o.joints === undefined
            ? `${name}Ride.at(seconds).archetype.state`
            : `${name}State(seconds)`;
        const homeState =
          o.joints === undefined
            ? `${name}Ride.at(0).archetype.state`
            : `${name}State(0)`;
        // The performance's articulation state composes on the ride's own.
        const read = `archetypes.AutoMovieArchetypeFrame.compose(${name}Ride.at(seconds).placement, ${name}Ride.at(seconds).archetype.articulate({ ...${state}, ...state }).affordance(id as Parameters<typeof ${name}.affordance>[0]).frame)`;
        const travel: string =
          aidTracks.has(o.subject)
            ? `, ${name}AidTrack`
            : o.trajectory === undefined && o.tow === undefined
              ? ""
              : `, (seconds) => {
    const { translation, rotation } = ${name}Ride.at(seconds).placement;
    return { position: translation, rotation };
  }, (id) => (seconds, state) => ${read}, Object.keys(${homeState}).map((articulation) => ({
    articulation, start: 0, travel: (seconds) => Reflect.get(${state}, articulation) ?? 0,
  }))`;
        const made: string = `AutoMovieMotionHumanObject.prop(${JSON.stringify(o.subject)}, ${name}, ${name}At${travel})`;
        const mount: string = o.mounted === undefined
          ? ""
          : `, mounted: ${indent(literal(o.mounted, imports), "  ")}`;
        if (o.worn === undefined)
          return mount === "" ? `  ${made},` : `  { ...${made}${mount} },`;
        if ("contact" in o.worn && o.worn.contact !== undefined)
          return `  { ...${made}${mount}, worn: { subject: ${JSON.stringify(o.worn.subject)}, bone: ${JSON.stringify(o.worn.bone)}, offset: ${name}Wear } },`;
        // A fitted piece is worn where its wearer's fitting binds it.
        return SceneArchetype.fits(o)
          ? `  { ...${made}${mount}, worn: ${identifier(o.worn.subject)}Costume.find((piece) => piece.model === ${name})!.worn },`
          : `  { ...${made}${mount}, worn: ${indent(literal(o.worn, imports), "  ")} },`;
      }),
      "];",
    );

    // A blade that starts seated in a carrier is staged with it.
    objects.forEach(
      (o: IPlaygroundComposition.IObject, index: number): void => {
        if (o.sheath === undefined) return;
        const carrier: number = objects.findIndex(
          (c: IPlaygroundComposition.IObject): boolean =>
            c.subject === o.sheath!.carrier,
        );
        const params: Omit<IPlaygroundComposition.ISheath, "carrier"> = {
          mouth: o.sheath.mouth,
          tip: o.sheath.tip,
          handle: o.sheath.handle,
          clearance: o.sheath.clearance,
        };
        const staged: string = `${identifier(o.subject)}Sheath`;
        imports.add("AutoMovieMotionProp");
        body.push(
          `const ${staged} = AutoMovieMotionProp.sheathe(props[${carrier}]!, props[${index}]!, ${literal(params, imports)});`,
          `props[${carrier}] = ${staged}.carrier;`,
          `props[${index}] = ${staged}.blade;`,
        );
      },
    );
  }

  // The performance reads the same composition and props as the player.
  imports.add("AutoMovieMotionHumanPerformance");
  body.push(
    "",
    "const input: IAutoMovieMotionHumanPerformance.IInput = {",
    `  seed: ${JSON.stringify(composition.seed)},`,
    "  performers: [",
    ...composition.performers.map(
      (p: IPlaygroundComposition.IPerformer): string =>
        `    { subject: ${JSON.stringify(p.subject)}, body: bodies[${JSON.stringify(p.body)}]!, at: { x: ${p.x}, y: ${p.y ?? 0}, z: ${p.z} }, yaw: ${p.yaw}, proficiency: { type: "level", level: ${JSON.stringify(p.proficiency)} } },`,
    ),
    "  ],",
    "  composition: scene.node,",
    ...(composition.forces === undefined
      ? []
      : [`  forces: ${value(composition.forces)},`]),
    ...(objects.length === 0 ? [] : ["  props,"]),
    ...(hasCues ? ["  cues,"] : []),
    "};",
    "return AutoMovieMotionHumanPerformance.prepare(input);",
  );

  const header: string[] = [
    `import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPerformance${templates.size === 0 ? "" : ", IAutoMovieMotionHumanTemplate"}${trajectories.length === 0 ? "" : ", IAutoMovieMotionTrajectory, IAutoMovieTransform"} } from "@automovie/interface";`,
    `import { ${[...imports].sort(AutoMovieEngineText.compareCodeUnits).join(", ")} } from "@automovie/motions";`,
    ...(fitsWornRegion ? ['import { AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform, AutoMovieEngineVector3 } from "@automovie/engine";'] : []),
    ...(objects.length === 0
      ? []
      : ['import * as archetypes from "@automovie/archetypes";']),
    "",
    ...Array.from(templates, ([name, template]) =>
      `declare const ${template}: IAutoMovieMotionHumanTemplate; // ${JSON.stringify(name)}`,
    ),
    ...requiredParts,
    ...(templates.size === 0 && requiredParts.length === 0 ? [] : [""]),
  ];
  const declarations = body.filter((line) => line.startsWith("declare const "));
  return [
    ...header,
    ...declarations,
    "const prepared = (() => {",
    ...body.filter((line) => !line.startsWith("declare const ")).map((line) => indent(line, "  ")).map((line) => line === "" ? "" : `  ${line}`),
    "})();",
    "const performance = prepared.value;",
  ].join("\n");
}

export namespace formatSceneChain {
  /** Format independent portions of the named performer chains for display. */
  export function excerpt(
    chains: readonly { subject: string; actions: readonly IPlaygroundComposition.IAction[] }[],
    rows: ISceneChainNames["rows"],
    module: string,
    previous?: string,
    notes: readonly string[] = [],
  ): string[] {
    const imports: Set<string> = new Set();
    const { calls, templates } = actionSource(
      rows,
      imports,
      (value): string => literal(value, imports).replace(/\n\s*/gu, " "),
    );
    if (previous === undefined) imports.add("AutoMovieMotionHumanChain");
    const body: string[] = chains.flatMap(({ subject, actions }): string[] => {
      const name: string = identifier(subject);
      const start: string = previous === undefined
        ? `AutoMovieMotionHumanChain.subject(${JSON.stringify(subject)})`
        : `${previous}.${name}`;
      const lines: string[] = [`  ${name}: ${start}`, ...calls(actions, "    ")];
      lines[lines.length - 1] += ",";
      return lines;
    });
    if (templates.size !== 0)
      throw new Error(`The scene excerpt names unpublished templates: ${[...templates.keys()].join(", ")}`);
    return [
      ...(imports.size === 0 ? [] : [`import { ${[...imports].sort(AutoMovieEngineText.compareCodeUnits).join(", ")} } from "@automovie/motions";`]),
      ...(previous === undefined ? [] : [`import { ${previous} } from "./${previous}";`]),
      "",
      ...notes,
      `export const ${module} = {`,
      ...body,
      "};",
    ];
  }
}

/** Bind the public action names and collect the imports used by their source. */
function actionSource(
  rows: ISceneChainNames["rows"],
  imports: Set<string>,
  value: (input: unknown) => string,
) {
  const templates: Map<string, string> = new Map();

  // The namespace a qualified name such as `HumanSocial.toast` is imported by.
  function use(expression: string): string {
    imports.add(expression.split(".")[0]!);
    return expression;
  }

  function playing(
    name: string,
    params: object,
    anchor?: string,
    catching?: IPlaygroundComposition.IAction["catching"],
  ): string {
    const row = Object.hasOwn(rows, name) ? rows[name] : undefined;
    const bound: string = value({ ...params, ...row?.fixed });
    const label: string = JSON.stringify(name);
    const id: string = anchor === undefined ? "" : `, anchor: ${JSON.stringify(anchor)}`;
    const catchProp: string = catching === undefined ? "" : `, catching: ${value(catching)}`;
    if (row?.public && row.playing !== undefined)
      return `{ ...${use(row.playing)}(${bound}), name: ${label}${id}${catchProp} }`;
    let template: string;
    if (row?.public) template = use(row.expression);
    else {
      template = `template${templates.size}`;
      if (!templates.has(name)) templates.set(name, template);
      template = templates.get(name)!;
    }
    return `{ name: ${label}, template: ${template}, params: ${bound}${id}${catchProp} }`;
  }

  function calls(actions: readonly IPlaygroundComposition.IAction[], by: string): string[] {
    return actions.flatMap((action): string[] => {
      const out: string[] = [
        `${by}.play(${indent(playing(action.name, action.params, action.anchor, action.catching), by)})`,
      ];
      if (action.until !== undefined)
        out.push(`${by}.until(${indent(value(AutoMovieEngineScheduleCut.normalize(action.until)), by)})`);
      if (action.over !== undefined && action.over.length !== 0)
        out.push(`${by}.over((overlay) =>`, `${by}  overlay`, ...calls(action.over, `${by}    `), `${by})`);
      if (action.sync !== undefined)
        out.push(`${by}.sync(${indent(value(action.sync), by)})`);
      return out;
    });
  }
  return { calls, playing, templates, use };
}

function indent(text: string, by: string): string {
  return text.split("\n").join(`\n${by}`);
}

/** The words a variable cannot be named. */
const RESERVED: ReadonlySet<string> = new Set<string>(
  "break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static implements interface package private protected public await arguments eval".split(
    " ",
  ),
);

/**
 * A subject id as a variable name: a reserved word, or one that starts with a
 * digit, is changed so it is not one.
 */
function identifier(subject: string): string {
  const name: string = subject.replace(/[^A-Za-z0-9_$]/g, "_");
  return /^[0-9]/.test(name)
    ? `_${name}`
    : RESERVED.has(name)
      ? `${name}_`
      : name;
}

/**
 * A value as a TypeScript literal: short objects on one line, longer ones one
 * member a line; it records the namespaces it names.
 */
function literal(value: unknown, imports: Set<string>): string {
  if (Array.isArray(value)) {
    const items: string[] = value.map((v: unknown): string =>
      literal(v, imports),
    );
    const flat: string = `[${items.join(", ")}]`;
    return flat.length <= 60 ? flat : `[\n  ${items.join(",\n  ")},\n]`;
  }
  if (typeof value === "object" && value !== null) {
    const seat: unknown = (value as Record<string, unknown>)["$seat"];
    const aperture: unknown = (value as Record<string, unknown>)["$aperture"];
    if (typeof seat === "string" || typeof aperture === "string") {
      const id: unknown = (value as Record<string, unknown>)["id"];
      if (typeof aperture === "string") {
        imports.add("AutoMovieMotionHumanObject");
        return `AutoMovieMotionHumanObject.prepareApertures(${identifier(aperture)})(${identifier(aperture)}At)${typeof id === "string" ? `.find((o) => o.id === ${JSON.stringify(id)})!` : "[0]!"}`;
      }
      imports.add("AutoMovieMotionHumanObject");
      return `AutoMovieMotionHumanObject.prepareSeat(${identifier(seat as string)}${typeof id === "string" ? `, ${JSON.stringify(id)}` : ""})(${identifier(seat as string)}At)`;
    }
    const entries: string[] = Object.entries(value).map(
      ([key, inner]: [string, unknown]): string =>
        `${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${literal(inner, imports).replaceAll("\n", "\n  ")}`,
    );
    if (entries.length === 0) return "{}";
    const flat: string = `{ ${entries.join(", ")} }`;
    return flat.length <= 60 && !flat.includes("\n")
      ? flat
      : `{\n  ${entries.join(",\n  ")},\n}`;
  }
  return JSON.stringify(value);
}

/**
 * Emit the stated parameters and any variant under the producer's declared key,
 * such as `kind`, `frame` or `format`.
 */
function options(object: IPlaygroundComposition.IObject, key: string): string {
  const entries: [string, unknown][] = Object.entries({
    ...(object.params ?? {}),
    ...(object.kind === undefined ? {} : { [key]: object.kind }),
  });
  return entries.length === 0
    ? "{}"
    : `{ ${entries.map(([key, value]: [string, unknown]): string => `${key}: ${JSON.stringify(value)}`).join(", ")} }`;
}
