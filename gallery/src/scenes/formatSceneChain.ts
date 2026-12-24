import type { AutoMovieHumanoidBone, IAutoMovieError, IAutoMovieMotionPerformance } from "@automovie/interface";

import { ArchetypeRegistry } from "../archetypes/ArchetypeRegistry";
import { PlaygroundConstraintRefusal } from "../playground/package/PlaygroundConstraintRefusal";
import { performerModel } from "../playground/package/performerModel";
import { playgroundCues, type IPlaygroundCues } from "../playground/package/playgroundCues";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { sceneFrame } from "./data/sceneFrame";
import { SceneArchetype } from "./package/SceneArchetype";
import { fittedBone } from "./package/fittedBone";
import { sceneTrajectoryBuilder } from "./sceneTrajectoryBuilder";
import type { ISceneChainNames } from "./structures/ISceneChainNames";

function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Display the scene's pure declarations and its `@automovie/compiler` public-facade calls. */
export function formatSceneChain(
  composition: IPlaygroundComposition,
  names: ISceneChainNames,
): string {
  const objects: readonly IPlaygroundComposition.IObject[] =
    composition.objects ?? [];
  const garments: readonly IPlaygroundComposition.IGarment[] =
    composition.garments ?? [];
  const trajectories = new Map<IPlaygroundComposition.IObject, string | null>();
  // What keeps an object from the trajectory it states.
  const undriven: Map<IPlaygroundComposition.IObject, readonly IAutoMovieError[]> = new Map();
  for (const object of objects) {
    if (object.tow !== undefined) trajectories.set(object, null);
    else if (object.trajectory !== undefined) {
      const planner = sceneTrajectoryBuilder(object);
      if (planner.success) trajectories.set(object, planner.value);
      else undriven.set(object, planner.errors);
    }
  }
  const imports: Set<string> = new Set<string>();
  const declarationsBody: string[] = [];
  const sessionBody: string[] = [];
  const requiredParts: string[] = [];
  const seats: ISeatSource[] = [];
  const seatsBySubject: Map<string, Map<string | undefined, ISeatSource>> = new Map();
  const bindings: Set<string> = new Set([
    "bodies", "errors", "warnings", "readResult", "unavailable", "cues", "props", "garments", "input", "value",
    "prepared", "performance", "AutoMovieCompiler", "compiler", "archetypes", "Object", "undefined", "seconds", "location",
    "roots", "reader", "over", "AutoMovieMotionHumanChain", "AutoMovieMotionHumanObject",
    "AutoMovieMotionProp", "AutoMovieMotionHumanLocomotion",
  ]);
  for (const row of Object.values(names.rows)) {
    bindings.add(row.expression.split(".")[0]!);
  }
  const subjectNames: Map<string, string> = new Map();
  function claim(stem: string, suffixes: readonly string[] = [""]): string {
    let candidate: string = stem;
    while (suffixes.some((suffix) => bindings.has(candidate + suffix))) candidate += "_";
    for (const suffix of suffixes) bindings.add(candidate + suffix);
    return candidate;
  }
  function nameOf(subject: string): string {
    const previous: string | undefined = subjectNames.get(subject);
    if (previous !== undefined) return previous;
    const name: string = claim(identifier(subject) || "subject", [
      "", "At", "Compiled", "Measure", "Fitting",
      "Trajectory", "Ride", "Joints", "KeyTracks", "Tracks", "Gaits", "Instants",
    ]);
    subjectNames.set(subject, name);
    return name;
  }
  for (const { subject } of [...objects, ...composition.performers]) nameOf(subject);
  function value(v: unknown): string {
    return indent(literal(v, imports, { seat: seatSource }), "  ");
  }
  function seatSource(subject: string, id: string | undefined): string {
    let byId: Map<string | undefined, ISeatSource> | undefined =
      seatsBySubject.get(subject);
    if (byId === undefined) {
      byId = new Map();
      seatsBySubject.set(subject, byId);
    }
    const existing: ISeatSource | undefined = byId.get(id);
    if (existing !== undefined) return existing.name;
    const name: string = claim(`${nameOf(subject)}Seat${seats.length}`);
    const entry: ISeatSource = { name, subject, id };
    byId.set(id, entry);
    seats.push(entry);
    return name;
  }
  function placedSecond(at: IPlaygroundComposition.Seconds, stem: string, mayHold: boolean): string {
    if (typeof at === "number") return String(at);
    const name: string = claim(stem);
    sessionBody.push(
      `// Place ${value(at)} on the performance's clock.`,
      `declare const ${name}: ${mayHold ? "number | undefined" : "number"};`,
    );
    return name;
  }
  const { calls, playing, templates, use } = actionSource(
    names.rows, imports, composition.performers, value, claim,
  );

  // The model of a performer, a person of the stock by name.
  function bodySource(body: IPlaygroundComposition.Body, subject: string): string {
    return typeof body === "string"
      ? `bodies[${JSON.stringify(body)}]!`
      : value({ ...body, id: subject });
  }

  // The model of the performer a fitted costume piece is worn by.
  function wearer(subject: string): string {
    const found: IPlaygroundComposition.IPerformer | undefined =
      composition.performers.find(
        (p: IPlaygroundComposition.IPerformer): boolean => p.subject === subject,
      );
    return bodySource(found?.body ?? subject, subject);
  }

  declarationsBody.push(
    "// Each body id's human declaration, prepared from the site's parameters.",
    "declare const bodies: Record<string, IAutoMovieHumanDeclaration>;",
    "",
    'const location = { file: "scene.ts", line: 1, column: 1 } as const;',
    "const errors: IAutoMovieError[] = [];",
    "const warnings: IAutoMovieError[] = [];",
    "function readResult<T, F>(result: IAutoMovieResult<T, IAutoMovieError, F>): T | F {",
    "  warnings.push(...(result.warnings ?? []));",
    "  if (!result.success) errors.push(...result.errors);",
    "  return result.value;",
    "}",
    "const unavailable = () => ({ success: false as const, value: null, errors, warnings });",
    "",
  );

  const fits: boolean = objects.some((o) => SceneArchetype.fits(o));
  const layered: boolean = new Set(objects.flatMap((o) =>
    SceneArchetype.fits(o) ? [`${o.worn.subject}:${fittedBone(o, o.worn).value}`] : [])).size
    !== objects.filter((o) => SceneArchetype.fits(o)).length;
  const compiledObjectNames: string[] = [];
  const measuredBodies: Map<string, string> = new Map();
  const seated: Map<string, AutoMovieHumanoidBone> = new Map();
  // The measure and the name of the outermost piece on each wearer's bone.
  const layers: Map<string, { measure: string; piece: string }> = new Map();

  for (const o of objects) {
    const name: string = nameOf(o.subject);
    const worn: IPlaygroundComposition.IWornFitted | undefined = SceneArchetype.fits(o) ? o.worn : undefined;
    const missingWearer: IPlaygroundComposition.IWornFitted | undefined =
      worn !== undefined && !composition.performers.some(({ body, subject }) =>
        subject === worn.subject && performerModel.human(body, subject) !== null)
        ? worn
        : undefined;
    const factory: ArchetypeRegistry.IFactory | undefined = ArchetypeRegistry.get(o.producer);
    const producer: string =
      factory?.expression ?? `archetypes.${o.producer}`;
    // Saved compositions store the selector under `kind`.
    const made: string = options(o, factory?.variant.key || "kind");
    if (missingWearer !== undefined) {
      declarationsBody.push(
        `errors.push(${value(PlaygroundConstraintRefusal.finding(
          o.subject, "worn.subject", missingWearer.subject,
          `${o.subject} is fitted to the measures of a person, and no person named ${missingWearer.subject} is placed.`,
          "Name a placed person as the wearer.",
        ))});`,
        `const ${name} = null;`,
      );
      continue;
    }
    if (worn !== undefined) {
      let measureVar: string | undefined = measuredBodies.get(worn.subject);
      if (measureVar === undefined) {
        measureVar = `${nameOf(worn.subject)}Measure`;
        measuredBodies.set(worn.subject, measureVar);
        sessionBody.push(
          `const ${measureVar} = readResult(compiler.model.product(${wearer(worn.subject)}, { type: "measure" }));`,
        );
      }
      // A piece over another one is built to the outside of that one.
      const bone = fittedBone(o, worn);
      if (bone.success) {
        seated.set(o.subject, bone.value);
        const key: string = `${worn.subject}:${bone.value}`;
        const beneath = layers.get(key);
        if (beneath !== undefined) {
          const { measure, piece } = beneath;
          measureVar = `${name}Measure`;
          sessionBody.push(
            `const ${measureVar} = ${measure} === null || ${piece}Compiled === null ? null : over(${measure}, ${piece}Compiled.model.dimensions);`,
          );
        }
        layers.set(key, { measure: measureVar, piece: name });
      }
      const fitted: string = `${made === "{}" ? "{ " : `${made.slice(0, -2)}, `}location, id: ${JSON.stringify(o.subject)}, measure: ${measureVar} }`;
      const call: string = `${producer}(${fitted}${o.seed === undefined ? "" : `, ${JSON.stringify(o.seed)}`})`;
      sessionBody.push(
        `const ${name} = ${measureVar} === null ? null : ${call};`,
        `const ${name}Compiled = ${name} === null ? null : readResult(compiler.model.compile(${name}));`,
      );
      compiledObjectNames.push(name);
    } else {
      const withMeta: string = `${made === "{}" ? "{ " : `${made.slice(0, -2)}, `}location, id: ${JSON.stringify(o.subject)} }`;
      const call: string = `${producer}(${withMeta}${o.seed === undefined ? "" : `, ${JSON.stringify(o.seed)}`})`;
      declarationsBody.push(`const ${name} = ${call};`);
      sessionBody.push(
        `const ${name}Compiled = readResult(compiler.model.compile(${name}));`,
        `if (${name}Compiled === null) return unavailable();`,
      );
      compiledObjectNames.push(name);
    }
    const rotation = o.rotation ?? sceneFrame.axisAngle({ x: 0, y: 1, z: 0 }, o.yaw);
    sessionBody.push(
      `const ${name}At = { id: ${JSON.stringify(o.subject)}, location, subject: { type: "reference" as const, target: "model" as const, id: ${JSON.stringify(o.subject)}, location }, frame: { position: { x: ${o.x}, y: ${o.y ?? 0}, z: ${o.z} }, rotation: ${literal(rotation, imports)} }${o.fixed === true ? ", fixed: true" : ""}${o.mounted === undefined ? "" : `, mounted: ${indent(literal(o.mounted, imports), "  ")}`} };`,
    );
    for (const error of undriven.get(o) ?? []) sessionBody.push(`errors.push(${value(error)});`);
  }

  // Each fitted piece is seated on the bone its model covers.
  for (const object of objects) {
    if (!SceneArchetype.fits(object) || object.soft !== undefined) continue;
    const { subject } = object.worn;
    if (!composition.performers.some((person) => person.subject === subject)) continue;
    const bone = fittedBone(object, object.worn);
    if (!bone.success) {
      sessionBody.push(...bone.errors.map((error) => `errors.push(${value(error)});`));
      continue;
    }
    const name: string = nameOf(object.subject);
    sessionBody.push(
      `const ${name}Fitting = ${name}Compiled === null ? undefined : ${use("AutoMovieMotionProp.wear")}({`,
      `  wearer: ${JSON.stringify(subject)}, bone: ${JSON.stringify(bone.value)}, height: ${name}Compiled.model.dimensions.height!,`,
      "}).seat;",
    );
  }

  for (const [object, planner] of trajectories) {
    const name: string = nameOf(object.subject);
    if (object.tow !== undefined) {
      sessionBody.push(
        `// Use AutoMovieMotionVehicle.tow on ${nameOf(object.tow.leader)}'s ${object.tow.site} site for the same film interval.`,
        `declare const ${name}Ride: IRide;`,
      );
    } else {
      const { at, ...route } = object.trajectory!;
      const trajectory = {
        ...route,
        start: { x: object.x, z: object.z, heading: object.yaw },
      };
      const clock: string = placedSecond(at ?? 0, `${name}StartTime`, false);
      const routeName: string = `${name}Trajectory`;
      sessionBody.push(
        `const ${routeName}: IAutoMovieMotionTrajectory.ITrajectory = { ...${value(trajectory)}, time: ${clock} };`,
        `// Supply the posed model and instants from ${planner} for this trajectory.`,
        `declare const ${name}Ride: IRide;`,
      );
    }
    if (object.joints === undefined) continue;
    const joints: string[] = Object.entries(object.joints).map(([joint, keys], index): string => {
      const source: string[] = keys.map(({ seconds, value }, key): string =>
        `    { seconds: ${placedSecond(seconds, `${name}Joint${index}Key${key}Time`, true)}, value: ${value} },`,
      );
      return `  ${JSON.stringify(joint)}: [\n${source.join("\n")}\n  ],`;
    });
    sessionBody.push(
      `const ${name}Joints: Record<string, readonly { seconds: number | undefined; value: number }[]> = {\n${joints.join("\n")}\n};`,
      `const ${name}KeyTracks = Object.entries(${name}Joints).map(([joint, source]) => {`,
      "  const keys: { seconds: number; value: number }[] = [];",
      "  for (const { seconds, value } of source) {",
      "    if (seconds === undefined) break;",
      "    keys.push({ seconds, value });",
      "  }",
      "  return { joint, keys };",
      "});",
    );
  }

  const hasCues: boolean =
    trajectories.size !== 0 || composition.cues !== undefined;
  if (hasCues) {
    sessionBody.push(
      "",
      `const cues: NonNullable<IAutoMovieMotionPerformance["cues"]> = ${value(
        Object.fromEntries(Object.entries(composition.cues ?? {}).map(([name, track]) => [
          name,
          "type" in track ? track : track.map(({ name, seconds }) => ({ name, time: seconds })),
        ])),
      )};`,
    );
    for (const object of trajectories.keys()) {
      const name: string = nameOf(object.subject);
      sessionBody.push(
        `const ${name}Instants = ${name}Ride.instants`,
        '  .filter(({ label }) => !label.startsWith("gait:"))',
        "  .map(({ label, time }) => ({ name: label, time }));",
        `if (${name}Instants.length !== 0) cues[${JSON.stringify(`${object.subject}:trajectory`)}] = ${name}Instants;`,
        `const ${name}Gaits = ${name}Ride.instants`,
        '  .filter(({ label }) => label.startsWith("gait:"))',
        "  .map(({ label, time }) => ({ name: label, time }));",
        `if (${name}Gaits.length !== 0) cues[${JSON.stringify(`${object.subject}:gaits`)}] = ${name}Gaits;`,
      );
    }
  }
  if (objects.length !== 0) sessionBody.push("");
  const beforeActions: number = sessionBody.length;

  // The variable that holds each performer's track so far.
  const tracks: Map<string, string> = new Map();
  function opening(subject: string): string {
    imports.add("AutoMovieMotionHumanChain");
    return `AutoMovieMotionHumanChain.subject(${JSON.stringify(subject)}, location)`;
  }

  for (const performer of composition.performers) {
    if (performer.actions.length === 0) continue;
    sessionBody.push(
      `// ${performer.subject}: body ${performerModel.bodyName(performer.body)}, at (${performer.x}, ${performer.z}) m${performer.y === undefined ? "" : `, ${performer.y} m up`}, facing ${performer.yaw}°, ${performer.proficiency}`,
      `const ${nameOf(performer.subject)} = ${opening(performer.subject)}`,
      ...calls(performer.subject, performer.actions, "  "),
    );
    sessionBody[sessionBody.length - 1] += ";";
    sessionBody.push("");
    tracks.set(performer.subject, nameOf(performer.subject));
  }

  // Each shared act starts once every track placed before it has ended.
  composition.mutuals.forEach((mutual, index): void => {
    const parts = names.mutuals[index] ?? undefined;
    const cast: readonly string[] = parts?.map(({ subject }) => subject) ?? Object.values(mutual.cast);
    imports.add("AutoMovieMotionHumanChain");
    let together: string;
    if (parts === undefined) {
      const name: string = claim(`mutualParts${index}`);
      requiredParts.push(
        `declare const ${name}: readonly AutoMovieMotionHumanChain.IPart[]; // ${JSON.stringify(mutual.name)}: ${cast.join(", ")}`,
      );
      together = `AutoMovieMotionHumanChain.together(${name})`;
    } else together = `AutoMovieMotionHumanChain.together([
${parts.map(({ subject, id, role, act }) =>
  `  { chain: ${tracks.get(subject) ?? opening(subject)}, playing: ${indent(playing(act.name, act.params, { id, role }), "  ")} },`,
).join("\n")}
])`;
    if ([...tracks.keys()].some((subject) => !cast.includes(subject))) {
      const before: string = claim(`before${index}`);
      sessionBody.push(
        `const ${before} = [${[...tracks.values()].join(", ")}].flatMap(({ subject, actions }) =>`,
        "  actions.map(({ id }) => ({ performer: subject, action: id })));",
      );
      together += `.map((track) =>\n  track.sync({ type: "join", after: [${before}[0]!, ...${before}.slice(1)] }))`;
    }
    const shared: string[] = cast.map((subject): string => claim(`${nameOf(subject)}Shared`));
    sessionBody.push(`const [${shared.join(", ")}] = ${together};`, "");
    cast.forEach((subject, part): void => { tracks.set(subject, shared[part]!); });
  });

  if (objects.length !== 0) {
    imports.add("AutoMovieMotionHumanObject");
    sessionBody.push(
      "",
      fits
        ? "const props: (IAutoMovieMotionPerformance.IProp | null)[] = ["
        : "const props: IAutoMovieMotionPerformance.IProp[] = [",
      ...objects.map((o: IPlaygroundComposition.IObject): string => {
        const name: string = nameOf(o.subject);
        if (o.soft !== undefined)
          return `  AutoMovieMotionHumanObject.textile(${name}At, ${indent(literal(o.soft, imports), "  ")}),`;
        const made: string = `AutoMovieMotionHumanObject.prop(${name}At)`;
        if (o.sheath !== undefined) {
          const { carrier, ...socket } = o.sheath;
          if (!objects.some((candidate) => candidate.subject === carrier)) {
            sessionBody.push(`errors.push(${value(PlaygroundConstraintRefusal.finding(
              o.subject, "sheath.carrier", carrier,
              `The composition does not place the carrier ${carrier}.`,
              "Name the placed carrier or remove its attachment.",
            ))});`);
            return `  ${made},`;
          }
          imports.add("AutoMovieMotionProp");
          return `  { ...${made}, mate: AutoMovieMotionProp.sheathe(${JSON.stringify(carrier)}, ${JSON.stringify(o.subject)}, ${literal(socket, imports)}).seat },`;
        }
        if (o.worn === undefined) return `  ${made},`;
        if ("contact" in o.worn && o.worn.contact !== undefined)
          return `  { ...${made}, mate: { type: "contact", wearer: ${JSON.stringify(o.worn.subject)}, bone: ${JSON.stringify(o.worn.bone)}, region: ${JSON.stringify(o.worn.contact.region)}, site: ${JSON.stringify(o.worn.contact.site)}, offset: ${indent(literal(o.worn.offset, imports), "  ")} } },`;
        if ("hip" in o.worn && o.worn.hip !== undefined) {
          const mate: string = `${use("AutoMovieMotionProp.hang")}(${JSON.stringify(o.worn.subject)}, ${value({ ...o.worn.hip, rotation: o.worn.offset.rotation })}).seat`;
          return `  { ...${made}, mate: ${mate} },`;
        }
        if (SceneArchetype.fits(o)) {
          const bone: AutoMovieHumanoidBone | undefined = seated.get(o.subject);
          return bone === undefined
            ? "  null,"
            : `  ${name} === null || ${name}Fitting === undefined ? null : { ...${made}, mate: ${name}Fitting },`;
        }
        return `  { ...${made}, worn: ${indent(literal(o.worn, imports), "  ")} },`;
      }),
      "];",
    );
  }

  if (seats.length !== 0) {
    imports.add("AutoMovieMotionHumanObject");
    const seatedBindings: string[] = [];
    for (const { name, subject, id } of seats) {
      const object: IPlaygroundComposition.IObject | undefined = objects.find((placed) => placed.subject === subject);
      if (object === undefined) {
        seatedBindings.push(
          `errors.push(${value(PlaygroundConstraintRefusal.finding(
            subject, "seat", id, `No placed object named ${subject} supplies this seat.`,
            "Place the object or name a placed seat provider.",
          ))});`,
          "return unavailable();",
        );
        continue;
      }
      const seatId: string = id === undefined ? "" : `, ${JSON.stringify(id)}`;
      seatedBindings.push(
        `const ${name} = AutoMovieMotionHumanObject.prepareSeat(${JSON.stringify(subject)}${seatId});`,
      );
    }
    sessionBody.splice(beforeActions, 0, ...seatedBindings, "");
  }

  if (garments.length !== 0) {
    imports.add("AutoMovieMotionGarmentPose");
    const worn: string[] = garments.flatMap((garment): string[] => {
      const { subject, wearer: wearing, layer } = garment;
      const placed: Pick<IPlaygroundComposition.IObject, "x" | "y" | "z" | "yaw" | "rotation"> | undefined =
        [...composition.performers, ...objects].find((one) => one.subject === wearing);
      if (placed === undefined) {
        sessionBody.push(`errors.push(${value(PlaygroundConstraintRefusal.finding(
          subject, "garments.wearer", wearing,
          `Nobody and nothing in the scene is named ${wearing}.`,
          "Name a performer or an object of the composition as the wearer.",
        ))});`);
        return [];
      }
      const cloth: string = nameOf(subject);
      const { x, y, z, yaw } = placed;
      const rotation = placed.rotation ?? sceneFrame.axisAngle({ x: 0, y: 1, z: 0 }, yaw);
      sessionBody.push(`declare const ${cloth}: IAutoMovieMotionGarmentFit; // ${layer.garment.name} as a layer on ${wearing}`);
      return [
        `  { id: ${JSON.stringify(subject)}, location, frame: { position: { x: ${x}, y: ${y ?? 0}, z: ${z} }, rotation: ${literal(rotation, imports)} }, points: {}, soft: AutoMovieMotionGarmentPose.follow({ cloth: ${cloth}, wearer: ${JSON.stringify(wearing)} }) },`,
      ];
    });
    sessionBody.push("", "const garments: IAutoMovieMotionPerformance.IProp[] = [", ...worn, "];");
  }

  const rootList: string = compiledObjectNames.length === 0
    ? "[]"
    : `[${compiledObjectNames.join(", ")}].filter((model) => model !== null)`;
  sessionBody.push(
    "",
    `const roots = readResult(compiler.replace(${rootList}));`,
    "if (roots === null) return unavailable();",
    "const input: IAutoMovieMotionPerformance = {",
    '  type: "performance",',
    '  id: "scene",',
    "  location,",
    "  performers: [",
    ...composition.performers.map((p: IPlaygroundComposition.IPerformer): string => {
      const rotation = sceneFrame.axisAngle({ x: 0, y: 1, z: 0 }, p.yaw);
      return `    { id: ${JSON.stringify(p.subject)}, location, seed: ${JSON.stringify(composition.seed)}, source: { type: "spawn", subject: ${bodySource(p.body, p.subject)}, frame: { position: { x: ${p.x}, y: ${p.y ?? 0}, z: ${p.z} }, rotation: ${literal(rotation, imports)} } }, profile: { proficiency: { type: "level", level: ${JSON.stringify(p.proficiency)} } }, actions: ${tracks.has(p.subject) ? `${tracks.get(p.subject)}.actions` : "[]"} },`;
    }),
    "  ],",
    ...(composition.forces === undefined
      ? []
      : [`  forces: ${value(composition.forces)},`]),
    ...(garments.length !== 0
      ? [`  props: [${objects.length === 0 ? "" : fits
        ? "...props.filter((prop): prop is IAutoMovieMotionPerformance.IProp => prop !== null), "
        : "...props, "}...garments],`]
      : objects.length === 0 ? [] : [fits
        ? "  props: props.filter((prop): prop is IAutoMovieMotionPerformance.IProp => prop !== null),"
        : "  props,"]),
    ...(hasCues ? ["  cues,"] : []),
    "};",
    "const reader = readResult(compiler.motion.author.prepare(input));",
    "if (reader !== null) reader.read({ filmSecond: 0 });",
    "return errors.length === 0",
    "  ? { success: true as const, value: reader, warnings }",
    "  : { success: false as const, value: reader, errors, warnings };",
  );

  const header: string[] = [
    'import { AutoMovieCompiler } from "@automovie/compiler";',
    `import type { IAutoMovieError, IAutoMovieHumanDeclaration, IAutoMovieMotionPerformance, IAutoMoviePerformanceReader, IAutoMovieResult${layered ? ", IAutoMovieBodyMeasure" : ""}${garments.length === 0 ? "" : ", IAutoMovieMotionGarmentFit"}${trajectories.size === 0 ? "" : ", IAutoMovieMotionMovement, IAutoMovieMotionTrajectory"}${templates.size === 0 ? "" : ", IAutoMovieMotionHumanPlay"} } from "@automovie/interface";`,
    ...(imports.size === 0
      ? []
      : [`import { ${[...imports].sort(compareCodeUnits).join(", ")} } from "@automovie/motions";`]),
    ...(objects.length === 0
      ? []
      : ['import * as archetypes from "@automovie/archetypes";']),
    "",
    ...Array.from(templates, ([name, template]) =>
      `declare const ${template}: (params: object) => IAutoMovieMotionHumanPlay; // ${JSON.stringify(name)}`,
    ),
    ...requiredParts,
    ...(templates.size === 0 && requiredParts.length === 0 ? [] : [""]),
  ];
  const allBody = [...declarationsBody, ...sessionBody];
  const declarations = allBody.filter((line) => line.startsWith("declare const "));
  const usesUnavailable: boolean = allBody.some((line) => line.includes("return unavailable()"));
  const topLines = declarationsBody
    .filter((line) => !line.startsWith("declare const ") && (usesUnavailable || !line.startsWith("const unavailable =")))
    .map((line) => indent(line, "  "))
    .map((line) => line === "" ? "" : `  ${line}`);
  const innerLines = sessionBody
    .filter((line) => !line.startsWith("declare const "))
    .map((line) => indent(line, "    "))
    .map((line) => line === "" ? "" : `    ${line}`);
  return [
    ...header,
    ...declarations,
    ...(trajectories.size === 0 ? [] : rideSource()),
    ...(layered ? overSource() : []),
    "const prepared: IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieError, IAutoMoviePerformanceReader | null> = (() => {",
    ...topLines,
    "  const compiler = new AutoMovieCompiler();",
    "  try {",
    ...innerLines,
    "  } finally {",
    "    compiler.close();",
    "  }",
    "})();",
    "const performance = prepared.value;",
  ].join("\n");
}

/** The measure a piece is built to over another one, as `wornSurface` states it. */
function overSource(): string[] {
  return [
    "/** The body's measure at the outside of a piece worn on it. */",
    "function over(body: IAutoMovieBodyMeasure, piece: { thickness?: number; shellRadius?: number; headRadius?: number }): IAutoMovieBodyMeasure {",
    "  const by = piece.shellRadius === undefined || piece.headRadius === undefined",
    "    ? piece.thickness ?? 0",
    "    : piece.shellRadius - piece.headRadius;",
    "  return {",
    "    ...body,",
    "    headRadius: body.headRadius + by, upperArmRadius: body.upperArmRadius + by, forearmRadius: body.forearmRadius + by,",
    "    thighRadius: body.thighRadius + by, shankRadius: body.shankRadius + by,",
    "    chestBreadth: body.chestBreadth + 2 * by, chestDepth: body.chestDepth + 2 * by,",
    "  };",
    "}",
    "",
  ];
}

/** The declared movement and named instants of each displayed ride. */
function rideSource(): string[] {
  return [
    "interface IRide {",
    "  movement: IAutoMovieMotionMovement;",
    "  instants: readonly { label: string; time: number }[];",
    "}",
    "",
  ];
}

interface ISeatSource {
  name: string;
  subject: string;
  id: string | undefined;
}

interface ILiteralBindings {
  seat(subject: string, id: string | undefined): string;
}

export namespace formatSceneChain {
  /**
   * Format independent portions of the named performer chains for display.
   *
   * @param chains The portion of each chain to print.
   * @param cast Every performer's whole chain, whose anchors the portions name.
   */
  export function excerpt(
    chains: readonly ICastActions[],
    cast: readonly ICastActions[],
    rows: ISceneChainNames["rows"],
    module: string,
    previous?: string,
    notes: readonly string[] = [],
  ): string[] {
    const imports: Set<string> = new Set();
    const { calls, templates } = actionSource(
      rows,
      imports,
      cast,
      (value): string => literal(value, imports).replace(/\n\s*/gu, " "),
    );
    if (previous === undefined) imports.add("AutoMovieMotionHumanChain");
    const body: string[] = chains.flatMap(({ subject, actions }): string[] => {
      const name: string = identifier(subject);
      const start: string = previous === undefined
        ? `AutoMovieMotionHumanChain.subject(${JSON.stringify(subject)}, location)`
        : `${previous}.${name}`;
      const lines: string[] = [`  ${name}: ${start}`, ...calls(subject, actions, "    ")];
      lines[lines.length - 1] += ",";
      return lines;
    });
    if (templates.size !== 0)
      throw new Error(`The scene excerpt names unpublished templates: ${[...templates.keys()].join(", ")}`);
    return [
      ...(imports.size === 0 ? [] : [`import { ${[...imports].sort(compareCodeUnits).join(", ")} } from "@automovie/motions";`]),
      ...(previous === undefined ? [] : [`import { ${previous} } from "./${previous}";`]),
      "",
      ...(previous === undefined
        ? [`const location = { file: "${module}.ts", line: 1, column: 1 } as const;`, ""]
        : []),
      ...notes,
      `export const ${module} = {`,
      ...body,
      "};",
    ];
  }

  type ICastActions = Pick<IPlaygroundComposition.IPerformer, "subject" | "actions">;
}

/**
 * Bind the public action names and collect the imports used by their source.
 * The performers are the whole cast, whose anchors a printed action may name.
 */
function actionSource(
  rows: ISceneChainNames["rows"],
  imports: Set<string>,
  performers: Parameters<typeof playgroundCues>[0],
  value: (input: unknown) => string,
  claim: (name: string) => string = (name) => name,
) {
  const templates: Map<string, string> = new Map();
  const cues: IPlaygroundCues = playgroundCues(performers);
  let cuts: number = 0;

  // The namespace a qualified name such as `HumanSocial.toast` is imported by.
  function use(expression: string): string {
    imports.add(expression.split(".")[0]!);
    return expression;
  }

  // What a template returns, with the occurrence's own id or role when it has one.
  function playing(
    name: string,
    params: object,
    placed: { id?: string; role?: string } & Pick<IAutoMovieMotionPerformance.IAction, "at" | "until" | "pins" | "overlay"> = {},
  ): string {
    const row = Object.hasOwn(rows, name) ? rows[name] : undefined;
    const bound: string = value({ ...params, ...row?.fixed });
    if (row?.public !== true && !templates.has(name)) templates.set(name, claim(`template${templates.size}`));
    const play: string = `${row?.public === true ? use(row.expression) : templates.get(name)!}(${bound})`;
    const own: string = Object.entries(placed)
      .map(([key, stated]): string => `, ${key}: ${typeof stated === "string" ? JSON.stringify(stated) : value(stated)}`)
      .join("");
    return own === "" ? play : `{ ...${play}${own} }`;
  }

  /**
   * The plays of one overlay in order. One laid over another names it, and begins
   * where the one before it on the same carrier ends unless it is synced.
   */
  function laid(
    subject: string,
    actions: readonly IPlaygroundComposition.IAction[],
    overlay?: string,
  ): string[] {
    let before: string | undefined;
    return actions.flatMap((action): string[] => {
      const { anchor, over = [], sync, until } = action;
      const named: boolean = until?.type === "event" || over.length !== 0 || (overlay !== undefined && actions.length > 1);
      const id: string | undefined = anchor ?? (named ? `${action.name}-cut-${++cuts}` : undefined);
      const synced = sync === undefined ? undefined : cues.sync(sync);
      const at: IAutoMovieMotionPerformance.IStart | undefined = synced
        ?? (overlay === undefined || before === undefined
          ? undefined
          : { type: "instant", performer: subject, anchor: before, name: "end" });
      before = id;
      return [
        playing(action.name, action.params, {
          ...(id === undefined ? {} : { id }),
          ...(overlay === undefined ? {} : { overlay }),
          ...(at === undefined ? {}
            : synced !== undefined && sync?.align !== undefined ? { pins: [{ name: sync.align, at }] } : { at }),
          ...(until === undefined ? {} : { until: cues.until(until, subject, id ?? "") }),
        }),
        ...laid(subject, over, id),
      ];
    });
  }

  function calls(
    subject: string,
    actions: readonly IPlaygroundComposition.IAction[],
    by: string,
  ): string[] {
    return actions.flatMap((action): string[] => {
      const { anchor, over = [], sync, until } = action;
      // A cut at the action's own event names the action, so it needs an id.
      const id: string | undefined =
        anchor ?? (until?.type === "event" ? `${action.name}-cut-${++cuts}` : undefined);
      const play: string = indent(
        playing(action.name, action.params, id === undefined ? {} : { id }), by,
      );
      const out: string[] = [`${by}.play(${play})`];
      if (until !== undefined)
        out.push(`${by}.until(${indent(value(cues.until(until, subject, id ?? "")), by)})`);
      const [first] = over;
      if (over.length === 1 && first!.until === undefined && first!.sync === undefined && !first!.over?.length) {
        const placed = first!.anchor === undefined ? {} : { id: first!.anchor };
        out.push(`${by}.over(${indent(playing(first!.name, first!.params, placed), by)})`);
      } else if (over.length !== 0)
        out.push(`${by}.over([`, ...laid(subject, over).map((play): string => `${by}  ${indent(play, `${by}  `)},`), `${by}])`);
      const at = sync === undefined ? undefined : cues.sync(sync);
      if (at !== undefined)
        out.push(`${by}.sync(${indent(value(at), by)}${sync?.align === undefined ? "" : `, ${JSON.stringify(sync.align)}`})`);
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
function literal(value: unknown, imports: Set<string>, bindings?: ILiteralBindings): string {
  if (Array.isArray(value)) {
    const items: string[] = value.map((v: unknown): string =>
      literal(v, imports, bindings),
    );
    const flat: string = `[${items.join(", ")}]`;
    return flat.length <= 60 ? flat : `[\n  ${items.join(",\n  ")},\n]`;
  }
  if (typeof value === "object" && value !== null) {
    const seated: unknown = (value as Record<string, unknown>)["$seat"];
    const aperture: unknown = (value as Record<string, unknown>)["$aperture"];
    const id: unknown = (value as Record<string, unknown>)["id"];
    if (typeof aperture === "string") {
      imports.add("AutoMovieMotionHumanObject");
      return `AutoMovieMotionHumanObject.aperture(${JSON.stringify(aperture)}${typeof id === "string" ? `, ${JSON.stringify(id)}` : ""})`;
    }
    if (typeof seated === "string" && bindings !== undefined)
      return bindings.seat(seated, typeof id === "string" ? id : undefined);
    const entries: string[] = Object.entries(value).map(
      ([key, inner]): string =>
        `${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${literal(inner, imports, bindings).replaceAll("\n", "\n  ")}`,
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
  const entries = Object.entries({
    ...(object.params ?? {}),
    ...(object.kind === undefined ? {} : { [key]: object.kind }),
  });
  return entries.length === 0
    ? "{}"
    : `{ ${entries.map(([key, value]): string => `${key}: ${JSON.stringify(value)}`).join(", ")} }`;
}
