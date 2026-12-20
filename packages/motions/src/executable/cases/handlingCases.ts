import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanWalkParams,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { HumanPopulation } from "../population/HumanPopulation";
import { handlingGraspPerformance } from "./internal/handlingGraspPerformance";
import { handlingGraspVerdicts } from "./internal/handlingGraspVerdicts";
import { requireValue } from "./requireValue";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const shoulder = { type: "joint", performer: "a", path: ["rightUpperArm"] } as const;

/**
 * Keep each session alive while the page samples its case. Preserve a refusal
 * for every survey subject without the necessary T registration. A different
 * participant's measurements cannot supply those joints.
 */
export function* handlingCases(
  family?: "grasp",
  bodies: readonly string[] = ["f-small", "m-average", "m-tall"],
  only?: (name: string) => boolean,
  steps?: IAutoMovieMotionHumanWalkParams.ISteps,
): Generator<IMotionCaptureCase> {
  if (family !== undefined && family !== "grasp") return;
  for (const id of bodies) {
    const name = `handling-grasp-${id}`;
    if (only !== undefined && !only(name)) continue;
    const compiler = new AutoMovieCompiler();
    try {
      const end = HumanPopulation.ENDS.find((person) => person.name === id);
      if (end === undefined) throw new Error(`Unknown population body ${id}`);
      const subject: IAutoMovieHumanInput = {
        type: "human", id, parameters: HumanPopulation.params(end),
        location: { file: "packages/motions/src/executable/cases/handlingCases.ts", line: 38, column: 45 },
      };
      // Stage the same 10 cm lift as the water-bottle transfer case.
      yield handlingCases.grasp(compiler, subject, 0.1, steps);
    } catch (error) {
      yield {
        name, times: [], performers: [],
        verdicts: [{ name: "planned", passed: false, detail: String(error) }],
        ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
      };
    } finally {
      compiler.close();
    }
  }
}

export namespace handlingCases {
  /**
   * Set the work surfaces 15 cm and 10 cm below the elbow, the two edges of
   * Grandjean's light work band (Fitting the Task to the Man). Reach 85 percent
   * of the upper arm and forearm to the near wall of the original glass.
   */
  export function grasp(
    compiler: AutoMovieCompiler,
    subject: IAutoMovieHumanInput,
    lift: number,
    steps?: IAutoMovieMotionHumanWalkParams.ISteps,
  ): IMotionCaptureCase {
    const { motion, model } = compiler;
    const { glass } = handlingGraspPerformance;
    const measure = requireValue(model.product(subject, { type: "measure" }));
    const elbow = measure.shoulderHeight - measure.upperArm;
    const desk = elbow - 0.15;
    const surface = elbow - 0.1;
    const rehearsal = requireValue(motion.prepare(handlingGraspPerformance(subject, steps), {
      frames: [shoulder], keypoints: ["a"],
    }));
    function station(filmSecond: number, height: number): IAutoMovieRigidTransform {
      const sample = requireValue(rehearsal.read({ filmSecond }));
      const joint = sample.performers[0]?.frames[0];
      if (joint === undefined) throw new Error("The rehearsal requires the right shoulder.");
      const { x, z } = joint.world.translation;
      const y = glass.transform.position.y;
      return requireValue(motion.frame(rehearsal, "a", {
        type: "offset",
        of: {
          type: "extended", limb: "arm", side: "right", share: 0.85,
          of: {
            type: "world",
            transform: { position: { x, y: height + y, z }, rotation: identity },
          },
        },
        transform: { position: { x: 0, y: -y, z: glass.radius }, rotation: identity },
      }, { filmSecond }));
    }
    const stand = rehearsal.actions.find(({ action }) => action === "stand");
    if (stand === undefined) throw new Error("Missing opening stand.");
    const place = station(stand.interval.end, desk).position;
    const target = station(rehearsal.interval.end, surface);
    const source = handlingGraspPerformance(subject, steps, { place, target: target.position, lift });
    const reader = requireValue(motion.prepare(source, { ...handlingGraspVerdicts.demand, polygon: ["a"] }));
    function action(id: string): IAutoMoviePerformanceReader.IAction {
      const row = reader.actions.find((item) => item.performer === "a" && item.action === id);
      if (row === undefined) throw new Error(`Missing action ${id}`);
      return row;
    }
    function at(row: IAutoMoviePerformanceReader.IAction, name: string): number {
      const event = row.events.find((item) => item.name === name);
      if (event === undefined) throw new Error(`Missing ${row.action}.${name}`);
      return event.filmSecond;
    }
    const up = action("pickUp");
    const down = action("putDown");
    const closed = at(up, "gripClosed");
    const lifted = at(up, "lifted");
    const placed = at(down, "placed");
    const verdicts = handlingGraspVerdicts(motion, reader, {
      up: { start: up.entry, end: up.interval.end },
      down: { start: down.entry, end: down.interval.end },
      closed, lifted, placed, target, glass,
    });
    const overshoot = requireValue(motion.rangePeak(reader, "a", {
      interval: reader.interval, rate: { numerator: 24, denominator: 1 },
    })).value;
    verdicts.push({
      name: "every joint inside the default range of motion",
      passed: overshoot <= 1e-6,
      detail: `${overshoot.toFixed(4)} deg`,
    });

    const bones = requireValue(model.product(subject, { type: "polygonBind" }));
    const profile = requireValue(model.product(subject, { type: "profile" }));
    function performer(filmSecond: number): IAutoMoviePerformanceReader.ISubject {
      const actor = requireValue(reader.read({ filmSecond })).performers[0];
      if (actor === undefined) throw new Error("Missing displayed performer a.");
      return actor;
    }
    function centre(filmSecond: number): IAutoMovieVector3 {
      return requireValue(reader.prop("bottle", { filmSecond }, "handle")).position;
    }
    const trail: IAutoMovieVector3[] = [];
    const path: IAutoMovieVector3[] = [];
    for (let i = 0; up.entry + i / 48 <= reader.interval.end; ++i) {
      const time = up.entry + i / 48;
      const wrist = performer(time).frames[0];
      if (wrist === undefined) throw new Error("Missing right hand frame.");
      trail.push(wrist.world.translation);
      path.push(centre(time));
    }
    return {
      name: `handling-grasp-${subject.id}`,
      times: [
        { time: up.entry, label: "start" },
        { time: up.entry + 0.6 * (closed - up.entry), label: "reach 60 %" },
        { time: up.entry + 0.7 * (closed - up.entry), label: "reach 70 %" },
        { time: closed, label: "gripClosed" },
        { time: lifted, label: "lifted" },
        { time: (up.interval.end + down.entry) / 2, label: "carry" },
        { time: placed, label: "placed" },
        { time: reader.interval.end, label: "end" },
      ],
      performers: [{
        id: "a", body: { bones, profile },
        pose(filmSecond) {
          const actor = performer(filmSecond);
          if (actor.polygon === null) throw new Error("Missing measured polygon placements.");
          const compression = actor.motion?.pose.compression;
          return { posed: [...actor.polygon], ...(compression === undefined ? {} : { compression }) };
        },
      }],
      trails: [
        { color: 0xd04040, points: trail },
        { color: 0x4a8a5a, points: path },
      ],
      boxes: [
        { centre: { x: place.x, y: desk - 0.015, z: place.z }, half: { x: 0.3, y: 0.015, z: 0.2 }, color: 0xb8a888 },
        { centre: { x: target.position.x, y: surface - 0.015, z: target.position.z }, half: { x: 0.3, y: 0.015, z: 0.2 }, color: 0xb8a888 },
      ],
      solids: [{
        id: "bottle", shapes: [glass], color: 0x4a8a5a,
        frame: (filmSecond) => requireValue(reader.prop("bottle", { filmSecond })),
      }],
      targets: [{ at: centre(closed), radius: 0.02, color: 0x40a040 }],
      verdicts,
    };
  }
}
