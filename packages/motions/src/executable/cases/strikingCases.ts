import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { CAPTURE_BODIES } from "../internal/CAPTURE_BODIES";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { StrikingEventVerdicts } from "./StrikingEventVerdicts";
import { StrikingLimb } from "./StrikingLimb";
import { StrikingVerdicts } from "./StrikingVerdicts";
import { captureBody } from "./captureBody";
import { requireValue } from "./requireValue";
import { strikingScenarios } from "./strikingScenarios";

const LOCATION = {
  file: "packages/motions/src/executable/cases/strikingCases.ts",
  line: 20,
  column: 3,
} as const;

const TRACKED_JOINTS = [
  "leftHand",
  "rightHand",
  "leftFoot",
  "rightFoot",
  "chest",
  "upperChest",
  "leftUpperArm",
  "rightUpperArm",
  "leftUpperLeg",
  "rightUpperLeg",
  "leftLowerLeg",
  "rightLowerLeg",
] as const;

/*
 * Capture cases of the striking laws on the polygon man.
 */
export function* strikingCases(
  family?: string,
  only?: (name: string) => boolean,
  stage: strikingScenarios.IStage = {},
): Iterable<IMotionCaptureCase> {
  const kept: { name: string; scenario: strikingScenarios.Family; who: string; partner: string }[] = [];
  for (const who of CAPTURE_BODIES)
    for (const scenario of strikingScenarios.FAMILIES) {
      if (family !== undefined && family !== scenario) continue;
      if (scenario === "striking-observed-cover" && who !== "m-average") continue;
      const name = `${scenario}-${who}`;
      if (only !== undefined && !only(name)) continue;
      const partner = who === "m-tall" ? "f-small" : who === "f-small" ? "m-tall" : "m-average";
      kept.push({ name, scenario, who, partner });
    }

  for (const c of kept) {
    const compiler = new AutoMovieCompiler();
    try {
      yield build(compiler, c.name, c.scenario, c.who, c.partner, stage);
    } finally {
      compiler.close();
    }
  }
}

function build(
  compiler: AutoMovieCompiler,
  name: string,
  scenario: strikingScenarios.Family,
  whoName: string,
  partnerName: string,
  stage: strikingScenarios.IStage,
): IMotionCaptureCase {
  const subjectA: IAutoMovieHumanInput = captureBody(whoName, LOCATION);
  const subjectB: IAutoMovieHumanInput = captureBody(partnerName, LOCATION);
  let s: strikingScenarios.IScenario;
  let prepared: FamilyCaseKit.IPrepared;
  try {
    const measureA = requireValue(compiler.model.product(subjectA, { type: "measure" }));
    const measureB = requireValue(compiler.model.product(subjectB, { type: "measure" }));
    s = strikingScenarios(measureA, measureB, stage)[scenario]();
    prepared = perform(compiler, name, scenario, subjectA, subjectB, s, s.a);
  } catch (error) {
    if (sRefusalMatches(error, stage, scenario))
      return {
        ...FamilyCaseKit.refused(name, error),
        verdicts: [{ name: "refused as expected", passed: true, detail: String(error) }],
      };
    return FamilyCaseKit.refused(name, error);
  }
  const { motion, reader, bodies, warnings } = prepared;
  const ids = s.b === undefined ? ["a"] : ["a", "b"];
  const times: IMotionCaptureCase.ITime[] = [];
  const trails: { color: number; points: IAutoMovieVector3[] }[] = [];
  const verdicts: IMotionCaptureCase.IVerdict[] = [];

  for (const id of ids) {
    const other = ids.length > 1 ? (id === "a" ? "b" : "a") : undefined;
    for (const action of reader.actions.filter((row) => row.performer === id)) {
      if (action.action === "defend")
        verdicts.push(
          StrikingEventVerdicts.defence(id, {
            id: action.action,
            params: {},
            offset: 0,
            end: action.interval.end,
            motion: {
              end: action.interval.end,
              events: action.events.map((e) => ({ name: e.name, time: e.filmSecond })),
            },
          }),
        );
      if (action.action !== "punch" && action.action !== "kick" && action.action !== "knee")
        continue;
      const timed: StrikingVerdicts.ITimed = {
        offset: 0,
        end: action.interval.end,
        motion: {
          end: action.interval.end,
          events: action.events.map((e) => ({ name: e.name, time: e.filmSecond })),
        },
      };
      const contact = StrikingVerdicts.peak(timed);
      const limb = StrikingLimb.end(reader, id, action, contact);
      const chamber = StrikingVerdicts.at(timed, "chamber");
      times.push({ time: action.entry, label: `${id} ${action.action} launch` });
      times.push(
        chamber !== undefined && chamber > action.entry
          ? { time: chamber, label: `${id} chamber` }
          : { time: (action.entry + contact) / 2, label: `${id} mid` },
      );
      times.push({ time: contact, label: `${id} contact` });
      times.push({ time: action.interval.end, label: `${id} end` });

      const points: IAutoMovieVector3[] = [];
      for (let t = action.entry; t <= action.interval.end + 1e-9; t += 1 / 48) {
        const sample = requireValue(reader.read({ filmSecond: Math.min(t, action.interval.end) }));
        const frame = sample.performers.find((row) => row.id === id)?.frames.find(
          (f) => f.type === "joint" && f.path[0] === limb,
        );
        if (frame !== undefined) points.push(frame.world.translation);
      }
      trails.push({ color: id === "a" ? 0xd0503c : 0x3c7ad0, points });
      verdicts.push(
        ...StrikingVerdicts({
          motion,
          reader,
          id,
          other,
          action,
          limb,
          meets: s.meets[action.action],
        }),
      );
    }
  }

  if (s.late !== undefined) {
    const late = s.late;
    verdicts.push(
      StrikingEventVerdicts.refusal(() =>
        perform(compiler, `${name}-late`, scenario, subjectA, subjectB, s, late),
      ),
    );
  }
  times.sort((x, y) => x.time - y.time);

  return FamilyCaseKit.figures(compiler, reader, bodies, {
    name,
    times,
    trails,
    verdicts,
    diagnostics: warnings,
    metrics: {
      ...(s.b === undefined ? {} : { partner: partnerName, gap: s.gap }),
    },
  });
}

function sRefusalMatches(
  error: unknown,
  stage: strikingScenarios.IStage,
  scenario: strikingScenarios.Family,
): boolean {
  return scenario === "striking-jab-cover" && stage[scenario] !== undefined && error instanceof AggregateError;
}

function perform(
  compiler: AutoMovieCompiler,
  name: string,
  scenario: strikingScenarios.Family,
  subjectA: IAutoMovieHumanInput,
  subjectB: IAutoMovieHumanInput,
  s: strikingScenarios.IScenario,
  a: AutoMovieMotionHumanChainCore,
): FamilyCaseKit.IPrepared {
  const ids = s.b === undefined ? ["a"] : ["a", "b"];
  const frames: IAutoMoviePerformanceReader.IFrameRequest[] = ids.flatMap((performer) =>
    TRACKED_JOINTS.map((bone): IAutoMoviePerformanceReader.IFrameRequest => ({
      type: "joint",
      performer,
      path: [bone],
    })),
  );
  return FamilyCaseKit.perform(
    compiler,
    {
      name,
      seed: s.coverAfterContact?.seed ?? scenario,
      location: LOCATION,
      performers: [
        { subject: "a", body: subjectA, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
        ...(s.b === undefined
          ? []
          : [{ subject: "b", body: subjectB, at: { x: 0, y: 0, z: s.gap }, yaw: 180 }]),
      ],
      composition: s.b === undefined ? a : [a, s.b],
    },
    { shapes: ids, keypoints: ids, polygon: ids, frames },
  );
}
