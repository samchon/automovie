import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPart, IAutoMovieError, IAutoMovieRenderSoftPropFrame, IAutoMovieResult, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import { playgroundClothExchange } from "../../playground/package/playgroundClothExchange";
import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import { playgroundEntityGroupLaw } from "../../playground/package/playgroundEntityGroupLaw";
import { playgroundEntityLaw } from "../../playground/package/playgroundEntityLaw";
import { playgroundFracture } from "../../playground/package/playgroundFracture";
import { playgroundWaterLaw } from "../../playground/package/playgroundWaterLaw";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundTimeline } from "../../playground/structures/IPlaygroundTimeline";
import { SceneTrack } from "../../scenes/SceneTrack";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { ITake } from "../structures/ITake";
import { findThrown } from "./findThrown";
import { holdPlacements } from "./holdPlacements";

/**
 * Prepare the entity plans once and sample them, at each rate requested, on
 * the same clock and track format as a human take.
 *
 * Only the first recording reports to `observe` and `enter`. A later recording
 * reads the same plans and prepared water laws and repeats the preparation's
 * findings. The live readers give what a recording stores at any one second.
 *
 * A law that cannot be played leaves its object where it is placed, and a
 * study without a length is one still frame. Each has its finding.
 */
export function takeEntityMotion(
  composition: IPlaygroundComposition,
  motion: IPlaygroundComposition.IEntityMotion,
  rootId: string,
  observe?: (prepared: number, sampled: number, packed: number) => void,
  enter?: (stage: "recording" | "assembly") => void,
  compiler?: AutoMovieCompiler,
): takeEntityMotion.IRecorder {
  const started: number = observe === undefined ? 0 : performance.now();
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  if (composition.performers.length > 0 || composition.mutuals.length > 0)
    errors.push(PlaygroundConstraintRefusal.finding(
      "composition", "performers", composition.performers.map(({ subject }) => subject),
      "An entity study cannot contain a human chain.",
      "Place human chains in a separate composition.",
    ));
  if (composition.water !== undefined)
    errors.push(PlaygroundConstraintRefusal.finding(
      "composition", "water", composition.water,
      "An entity study declares its water with its entity laws.",
      "Move the water law into entityMotion.water.",
    ));
  const end: number = Math.max(0, motion.end);
  if (end === 0)
    errors.push(PlaygroundConstraintRefusal.finding(
      "composition", "entityMotion.end", motion.end,
      "An entity study needs a positive end.",
      "Set a positive study duration in seconds.",
    ));
  const { laws, groups, water: pools, cloth: exchange }: Omit<IPlaygroundComposition.IEntityMotion, "end"> =
    end === 0 ? { laws: [] } : motion;
  if (motion.laws.length === 0 && (motion.groups?.length ?? 0) === 0 &&
      (motion.water?.length ?? 0) === 0 && motion.cloth === undefined)
    errors.push(PlaygroundConstraintRefusal.finding(
      "composition", "entityMotion.laws", motion.laws,
      "An entity study needs at least one law.",
      "Supply an entity, group, water or cloth law.",
    ));

  const placed = new Map<string, IPlaygroundComposition.IObject>();
  const duplicates = new Set<string>();
  for (const object of composition.objects ?? []) {
    if (!placed.has(object.subject)) placed.set(object.subject, object);
    else if (!duplicates.has(object.subject)) {
      duplicates.add(object.subject);
      errors.push(PlaygroundConstraintRefusal.finding(
        object.subject, "objects.subject", object.subject,
        "Each entity study object needs a unique subject.",
        "Give each object a distinct subject.",
      ));
    }
  }
  const plans: Map<string, playgroundEntityLaw.IPlan> = new Map();
  const admitted = new Map<string, IPlacedEntity>();
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  const tracks: IPlaygroundTimeline.ITrack[] = [];
  const fractures: ITake.IFracture[] = [];
  const displayed = new Set<string>();
  const waterReaders: IWaterReader[] = [];
  let cloth: ((seconds: number) => IAutoMovieRenderSoftPropFrame) | undefined;
  let objects: IPlaygroundComposition.IObject[] = [];
  try {
    for (const [subject, object] of placed) {
      const built = PlaygroundConstraintRefusal.located(SceneArchetype.prepare(object, undefined, session), subject);
      warnings.push(...(built.warnings ?? []));
      if (!built.success) errors.push(...built.errors);
      if (built.value !== null) admitted.set(subject, { object, model: built.value });
    }
    objects = [...admitted.values()].map(({ object }) => object);
    const objectIndices = new Map(objects.map(({ subject }, index) => [subject, index]));
    function entityFor(subject: string, path: string): IPlacedEntity | undefined {
      if (!placed.has(subject))
        errors.push(PlaygroundConstraintRefusal.finding(
          subject, path, subject, `No placed entity is named ${subject}.`,
          "Name a placed object in the entity study.",
        ));
      return admitted.get(subject);
    }
    function available(subject: string, path: string): boolean {
      if (!displayed.has(subject)) return true;
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, path, subject, `Entity ${subject} has more than one displayed law.`,
        "Keep one displayed law per subject.",
      ));
      return false;
    }
    function withinStudy(name: string, subject: string, plan: playgroundEntityLaw.IPlan): boolean {
      errors.push(...(plan.errors ?? []));
      warnings.push(...(plan.warnings ?? []));
      if (plan.start < end) return true;
      errors.push(PlaygroundConstraintRefusal.finding(
        subject, "entityMotion.end", plan.start, `${name} starts at or after the end of its study.`,
        "Extend the study or start the law earlier.",
      ));
      return false;
    }
    function register(name: string, subject: string, plan: playgroundEntityLaw.IPlan): void {
      displayed.add(subject);
      plans.set(subject, plan);
      if (plan.unrealized !== true) addTrack(name, subject, plan.start, plan.end, plan.instants);
    }
    for (const [index, law] of laws.entries()) {
      const path = `entityMotion.laws[${index}].subject`;
      const entity = entityFor(law.subject, path);
      if (entity === undefined || !available(law.subject, path)) continue;
      const { object, model } = entity;
      if (law.name === "AutoMovieMotionProp.fracture") {
        const { plan, fracture } = playgroundFracture(law, object, model, end, composition.seed, session);
        if (!withinStudy(law.name, law.subject, plan)) continue;
        register(law.name, law.subject, plan);
        if (fracture !== undefined) fractures.push(fracture);
      } else {
        const plan = playgroundEntityLaw(law, object, model, end, session);
        if (withinStudy(law.name, law.subject, plan)) register(law.name, law.subject, plan);
      }
    }
    for (const [index, law] of (groups ?? []).entries()) {
      const inputs: SceneArchetype.Model[] = [];
      const subjects = new Set<string>();
      for (const [member, subject] of law.subjects.entries()) {
        const path = `entityMotion.groups[${index}].subjects[${member}]`;
        const entity = entityFor(subject, path);
        if (subjects.has(subject)) {
          errors.push(PlaygroundConstraintRefusal.finding(
            subject, path, subject,
            `The group names ${subject} more than once.`,
            "Name each member exactly once.",
          ));
          continue;
        }
        subjects.add(subject);
        if (entity !== undefined && available(subject, path)) inputs.push(entity.model);
      }
      if (inputs.length !== law.subjects.length) continue;
      const preparedGroup = playgroundEntityGroupLaw(law, inputs, session);
      warnings.push(...(preparedGroup.warnings ?? []));
      if (!preparedGroup.success) errors.push(...preparedGroup.errors);
      if (preparedGroup.value === null) continue;
      const group = preparedGroup.value;
      if (group.length !== law.subjects.length)
        throw new Error(`${law.name} did not prepare one plan per admitted subject`);
      group.forEach((plan, member) => {
        const subject: string = law.subjects[member]!;
        if (plan !== null && withinStudy(law.name, subject, plan)) register(law.name, subject, plan);
      });
    }
    if (exchange !== undefined) {
      const { subject, capsule, name, velocity } = exchange;
      const textile = entityFor(subject, "entityMotion.cloth.subject");
      const tip = entityFor(capsule, "entityMotion.cloth.capsule");
      const clothFree = available(subject, "entityMotion.cloth.subject");
      const capsuleFree = available(capsule, "entityMotion.cloth.capsule");
      if (textile !== undefined && tip !== undefined && clothFree && capsuleFree) {
        const setup = playgroundClothExchange(textile, tip, velocity, end, session);
        warnings.push(...(setup.warnings ?? []));
        if (!setup.success) errors.push(...setup.errors);
        if (setup.value !== null && withinStudy(name, capsule, setup.value.prop)) {
          cloth = setup.value.at;
          displayed.add(subject);
          register(name, capsule, setup.value.prop);
          addTrack(name, subject, setup.value.prop.start, setup.value.prop.end);
        }
      }
    }
    for (const [index, law] of (pools ?? []).entries()) {
      const path = `entityMotion.water[${index}]`;
      const pool = entityFor(law.subject, `${path}.subject`);
      if (pool === undefined || !available(law.subject, `${path}.subject`)) continue;
      if (law.name !== "AutoMovieMotionSail.prepareWake") {
        const water = playgroundWaterLaw(law, pool.object, end, undefined, undefined, pool.model, session);
        warnings.push(...(water.warnings ?? []));
        if (!water.success) errors.push(...water.errors);
        if (water.value !== null) {
          waterReaders.push({ subject: law.subject, read: water.value, name: law.name });
          displayed.add(law.subject);
        }
        continue;
      }
      const member = entityFor(law.params.hull, `${path}.params.hull`);
      if (member === undefined) continue;
      const hull = member.object;
      const length: number | undefined = member.model.dimensions.length;
      const plane = laws.find((candidate) => candidate.subject === hull.subject);
      const hullPlan = plans.get(hull.subject);
      if (plane?.name !== "AutoMovieMotionSail.plane" || plane.params.speed !== law.params.speed ||
          hull.rotation !== undefined || length === undefined || hullPlan === undefined) {
        errors.push(PlaygroundConstraintRefusal.finding(
          law.subject, "water.wake", law.params,
          "A straight-run wake needs a planing hull at the declared speed and heading.",
          "Use the placed hull and speed of an admitted straight planing law.",
        ));
        continue;
      }

      if (hullPlan.unrealized === true) {
        errors.push(PlaygroundConstraintRefusal.finding(
          law.subject, "water.wake", law.params.hull,
          `The wake is left out because ${hull.subject} does not move.`,
          "Correct the planing law of the hull.",
        ));
        continue;
      }
      const water = playgroundWaterLaw(law, pool.object, end, { length, heading: hull.yaw }, undefined, pool.model, session);
      warnings.push(...(water.warnings ?? []));
      if (!water.success) errors.push(...water.errors);
      if (water.value !== null) {
        waterReaders.push({
          subject: law.subject, read: water.value, name: law.name, hull: objectIndices.get(hull.subject)!,
        });
        displayed.add(law.subject);
      }
    }
  } finally {
    if (owned) session.close();
  }
  function addTrack(
    name: string,
    subject: string,
    start: number,
    until: number,
    instants: playgroundEntityLaw.IPlan["instants"] = [],
    into: IPlaygroundTimeline.ITrack[] = tracks,
  ): void {
    into.push({
      subject,
      spans: [{
        name,
        id: name,
        from: start,
        to: Math.min(until, end),
        overlay: false,
        events: instants
          .filter(({ time }): boolean => time >= 0 && time <= end)
          .map(({ name, time }): IPlaygroundTimeline.IEvent => ({ name, seconds: time })),
      }],
    });
  }
  if (errors.length > 0 && objects.length === 0)
    return settled({ success: false, value: null, errors, warnings });

  const readers: ((seconds: number) => SceneTrack.IPlacement[])[] = objects.map((object) => {
    const plan: playgroundEntityLaw.IPlan | undefined = plans.get(object.subject);
    if (plan === undefined) {
      const frame: SceneTrack.IPlacement = place(rootId, playgroundEntityLaw.placement(object));
      return (): SceneTrack.IPlacement[] => [frame];
    }
    return (seconds: number): SceneTrack.IPlacement[] => {
      const state: playgroundEntityLaw.ISample = plan.at(seconds);
      return [
        place(rootId, state.root),
        ...state.parts.map((part: IAutoMovieModelPart): SceneTrack.IPlacement =>
          place(SceneTrack.PROP_PART + part.id, part.transform === null ? IDENTITY : {
            position: part.transform.translation,
            rotation: part.transform.rotation,
          }),
        ),
      ];
    };
  });
  const props = objects.map(({ subject }) => subject);
  const live: Map<string, (seconds: number) => unknown> = new Map();
  for (const [index, subject] of props.entries()) live.set(`prop:${subject}`, readers[index]!);
  if (cloth !== undefined) live.set(`cloth:${exchange!.subject}`, cloth);
  for (const { subject, read, hull } of waterReaders)
    live.set(`water:${subject}`, (seconds: number): unknown =>
      read([seconds], hull === undefined ? undefined : [readers[hull]!(seconds)[0]!.position]).value);
  const turns: Map<string, (seconds: number) => Readonly<Record<string, number>>> = new Map();
  for (const [subject, plan] of plans) if (plan.turns !== undefined) turns.set(subject, plan.turns);
  let recorded: number = 0;
  return { live, turns, record };

  function record(fps: number): IAutoMovieResult<ITake, IAutoMovieError, ITake | null> {
    const primary: boolean = recorded++ === 0;
    const timed: boolean = primary && observe !== undefined;
    const found: IAutoMovieError[] = [...errors];
    const warned: IAutoMovieError[] = [...warnings];
    const shown: IPlaygroundTimeline.ITrack[] = [...tracks];
    const note = PlaygroundConstraintRefusal.prepareSampleObserver(found, warned);
    const lost = (error: unknown, subject: string, path: string, seconds: number): void =>
      note({ ...findThrown(error, subject, path), location: { subject, filmTime: seconds } });
    const drawn = readers.map((read, index) => {
      const object: IPlaygroundComposition.IObject = objects[index]!;
      return holdPlacements(
        read,
        () => [place(rootId, playgroundEntityLaw.placement(object))],
        (error, seconds) => lost(error, object.subject, "entityMotion", seconds),
      );
    });
    const count: number = AutoMovieRenderFrameGrid.last(end, fps) + 1;
    // Wakes follow the unquantized hull path. Several wakes can share a hull.
    const paths: Map<number, IAutoMovieVector3[]> = new Map();
    for (const { hull } of waterReaders)
      if (hull !== undefined && !paths.has(hull)) paths.set(hull, []);
    const times: number[] = [];
    const time = (frame: number): number => AutoMovieRenderFrameGrid.time(frame, end, fps);
    const prepared: number = timed ? performance.now() : 0;
    if (primary) enter?.("recording");
    const { orders, packed, packedMs, end: last }: SceneTrack.IRecording = SceneTrack.record(
      count,
      (_frame: number, seconds: number): SceneTrack.IPlacement[][] => {
        if (waterReaders.length !== 0 || cloth !== undefined) times.push(seconds);
        const groups = drawn.map((read) => read(seconds));
        for (const [hull, path] of paths) path.push(groups[hull]![0]!.position);
        return groups;
      },
      { subjects: props, time },
      [],
      timed,
    );
    if (!packed.success) found.push(...packed.errors);
    if (packed.value === null)
      return { success: false, value: null, errors: found, warnings: warned };
    if (!packed.success) {
      if (times.length !== 0) times.length = packed.value.frames;
      for (const path of paths.values()) path.length = packed.value.frames;
    }
    const water: ITake.IWater[] = [];
    for (const { read, name, hull } of waterReaders) {
      const sampled = read(
        times,
        hull === undefined ? undefined : paths.get(hull)!,
      );
      warned.push(...(sampled.warnings ?? []));
      if (!sampled.success) found.push(...sampled.errors);
      addTrack(name, sampled.value.subject, 0, last, [], shown);
      water.push(sampled.value);
    }
    let fabric: ITake.ICloth | undefined;
    let panel: IAutoMovieRenderSoftPropFrame | undefined;
    // A panel that cannot be read stays as it was read last, and is not drawn before it could be.
    const panels: readonly (IAutoMovieRenderSoftPropFrame | undefined)[] = cloth === undefined ? [] : times.map((seconds) => {
      try {
        panel = cloth!(seconds);
      } catch (error: unknown) {
        lost(error, exchange!.subject, "entityMotion.cloth", seconds);
      }
      return panel;
    });
    const first: IAutoMovieRenderSoftPropFrame | undefined = panels.find((each) => each !== undefined);
    if (first !== undefined) {
      const { indices, uvs, physicalVertices } = first.surface.mesh;
      fabric = {
        subject: first.subject,
        status: first.status,
        topology: {
          indices,
          // Mirroring a panel can put -0 on its edge. The take header uses JSON's single zero.
          uvs: uvs === null ? null : uvs.map((coordinate) => coordinate === 0 ? 0 : coordinate),
          ...(physicalVertices === undefined ? {} : { physicalVertices }),
        },
        ...(first.material === undefined ? {} : { material: first.material }),
        frames: panels.map((each) => {
          const { mesh, ...surface } = (each ?? first).surface;
          return { ...surface, mesh: { positions: mesh.positions, normals: mesh.normals } };
        }),
      };
    }
    const sampled: number = timed ? performance.now() : 0;
    if (primary) enter?.("assembly");
    const displayedFractures = fractures.filter((fracture) =>
      "partition" in fracture || ("impact" in fracture ? fracture.impact : fracture.from) <= last,
    );
    const displayedTracks = packed.success ? shown : shown.flatMap((track) => {
      const spans = track.spans.filter(({ from }) => from <= last).map((span) => ({
        ...span,
        to: Math.min(span.to, last),
        events: span.events.filter(({ seconds }) => seconds <= last),
      }));
      return spans.length === 0 ? [] : [{ ...track, spans }];
    });
    const take: ITake = {
      duration: last,
      track: {
        fps,
        frames: packed.value.frames,
        duration: last,
        orders,
        values: packed.value.values,
      },
      reflection: [...AutoMovieHumanCanonicalBody.REFLECTION],
      figures: [],
      props,
      ...(water.length === 0 ? {} : { water }),
      ...(fabric === undefined ? {} : { cloth: fabric }),
      ...(displayedFractures.length === 0 ? {} : { fractures: displayedFractures }),
      timeline: { duration: last, tracks: displayedTracks },
      ...(found.length === 0 ? {} : { errors: found }),
      ...(warned.length === 0 ? {} : { warnings: warned }),
    };
    if (timed) observe!(prepared - started, sampled - prepared - packedMs, performance.now() - sampled + packedMs);
    return found.length === 0
      ? { success: true, value: take, warnings: warned }
      : { success: false, value: take, errors: found, warnings: warned };
  }
}

export namespace takeEntityMotion {
  /** A prepared study: its recorder, and its readers at any second. */
  export interface IRecorder {
    /** Record the study at a rate. */
    record: (fps: number) => IAutoMovieResult<ITake, IAutoMovieError, ITake | null>;

    /**
     * The live displayed value of each channel by its kind and subject, such as
     * `prop:car`, `cloth:flag` or `water:pool`; empty when nothing can be drawn.
     */
    live: ReadonlyMap<string, (seconds: number) => unknown>;

    /** The angles in degrees, with every whole turn, of each subject that has a joint about one axis. */
    turns: ReadonlyMap<string, (seconds: number) => Readonly<Record<string, number>>>;
  }
}

/** Repeat what is wrong with a study that shows no object, for every rate requested. */
function settled(
  result: IAutoMovieResult.IFailure<null, IAutoMovieError>,
): takeEntityMotion.IRecorder {
  return {
    live: new Map(),
    turns: new Map(),
    record: (): IAutoMovieResult<ITake, IAutoMovieError, ITake | null> => ({
      ...result,
      errors: [...result.errors],
      ...(result.warnings === undefined ? {} : { warnings: [...result.warnings] }),
    }),
  };
}
/** A placed object paired with the model its producer admitted. */
interface IPlacedEntity {
  object: IPlaygroundComposition.IObject;
  model: SceneArchetype.Model;
}

/** A displayed water reader and the hull sample it may follow. */
interface IWaterReader {
  subject: string;
  read: playgroundWaterLaw.Reader;
  name: string;
  hull?: number;
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function place(bone: string, frame: IAutoMovieRigidTransform): SceneTrack.IPlacement {
  const { position, rotation } = frame;
  return {
    bone,
    position: { ...position },
    rotation: { ...rotation },
  };
}
