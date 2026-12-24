import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMovieHumanSide, IAutoMovieError, IAutoMoviePerformanceReader, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../internal/test/here";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { CAPTURE_BODIES } from "../internal/CAPTURE_BODIES";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { StrikingEventVerdicts } from "./StrikingEventVerdicts";
import { StrikingVerdicts } from "./StrikingVerdicts";
import { captureBody } from "./captureBody";
import type { capturePerformance } from "./capturePerformance";
import { judgeMotionFeaturePromise } from "./feature/judgeMotionFeaturePromise";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { orderTimes } from "./orderTimes";
import { requireValue } from "./requireValue";
import { strikingScenarios } from "./strikingScenarios";
import { takeValue } from "./takeValue";

const LOCATION = here();

/**
 * Every striking scenario for every survey body, each against the next body of
 * the survey, so that both partners' reach and height differ.
 */
export function* strikingCases(
  family?: string,
  only?: (name: string) => boolean,
): Iterable<IMotionCaptureCase> {
  for (const [index, who] of CAPTURE_BODIES.entries())
    for (const scenario of strikingScenarios.FAMILIES) {
      if (family !== undefined && family !== scenario) continue;
      const name = `${scenario}-${who}`;
      if (only !== undefined && !only(name)) continue;
      const compiler = new AutoMovieCompiler();
      const out: IMotionCaptureCase[] = [];
      try {
        const partner = CAPTURE_BODIES[(index + 1) % CAPTURE_BODIES.length]!;
        const built = FamilyCaseKit.attempt(out, name, () => build(compiler, name, scenario, who, partner));
        if (built !== null) yield built;
        else yield* out;
      } finally {
        compiler.close();
      }
    }
}

function build(
  compiler: AutoMovieCompiler,
  name: string,
  scenario: strikingScenarios.Family,
  who: string,
  partner: string,
): IMotionCaptureCase {
  const a = captureBody(who, LOCATION);
  const b = captureBody(partner, LOCATION);
  const found: IAutoMovieError[] = [];
  const s = strikingScenarios(
    takeValue(compiler.model.product(a, { type: "measure" }), found),
    takeValue(compiler.model.product(b, { type: "measure" }), found),
  )[scenario]();
  const ids = s.b === undefined ? ["a"] : ["a", "b"];
  const request: IAutoMoviePerformanceReader.IRequest = { shapes: ids, keypoints: ids, polygon: ids };
  function stage(track: AutoMovieMotionHumanChainCore): capturePerformance.IStage {
    return {
      name,
      seed: scenario,
      location: LOCATION,
      performers: [
        { subject: "a", body: a },
        ...(s.b === undefined ? [] : [{ subject: "b", body: b, at: { x: 0, y: 0, z: s.gap }, yaw: 180 }]),
      ],
      composition: s.b === undefined ? track : [track, s.b],
    };
  }
  const { motion, reader, bodies, warnings } = FamilyCaseKit.perform(compiler, stage(s.a), request);
  const playback = { motion, reader };
  const verdicts: IMotionCaptureCase.IVerdict[] = ids.flatMap((id) => everydayVerdicts.standard(playback, id));
  const times: IMotionCaptureCase.ITime[] = [];
  const trails: { color: number; points: IAutoMovieVector3[] }[] = [];

  // A defence is judged at the attacker's impact, and so is what the blow met.
  const outcomes = new Map<string, StrikingEventVerdicts.Outcome>();
  for (const { performer, action, against, promised } of s.defences ?? []) {
    const defence: StrikingEventVerdicts.IDefence = {
      read: FamilyCaseKit.event(reader, "read", performer, action),
      set: FamilyCaseKit.event(reader, "set", performer, action),
      impact: FamilyCaseKit.event(reader, "impact", against.performer, against.action),
    };
    outcomes.set(`${against.performer} ${against.action}`, StrikingEventVerdicts.classify(defence));
    verdicts.push(StrikingEventVerdicts.defence(`${performer} ${action} answers ${against.action}`, defence, promised));
    times.push({ time: defence.read, label: `${performer} reads` }, { time: defence.set, label: `${performer} set` });
  }

  for (const strike of s.strikes) {
    const label = `${strike.performer} ${strike.action}`;
    const action = reader.actions.find((row) => row.performer === strike.performer && row.action === strike.action);
    if (action === undefined) throw new Error(`${label} was not played.`);
    const impact = FamilyCaseKit.event(reader, "impact", strike.performer, strike.action);
    const chamber = FamilyCaseKit.event(reader, "chamber", strike.performer, strike.action);
    times.push(
      { time: action.entry, label: `${label} launch` },
      { time: chamber, label: `${label} chamber` },
      { time: impact, label: `${label} impact` },
      { time: action.interval.end, label: `${label} end` },
    );
    trails.push({ color: strike.performer === "a" ? 0xd0503c : 0x3c7ad0, points: trail(reader, strike, action) });
    verdicts.push(StrikingVerdicts.clear(playback, `${label} keeps every body apart`, action));
    if (strike.meets !== undefined) {
      const outcome = outcomes.get(label);
      const meets = "inTime" in strike.meets
        ? outcome === undefined ? [] : strike.meets[outcome]
        : strike.meets;
      verdicts.push(StrikingVerdicts.contact(playback, {
        name: `${label} contact`,
        striker: strike.performer, bone: strike.bone,
        other: strike.performer === "a" ? "b" : "a", impact, meets,
      }));
    }
    if (strike.air !== undefined) {
      const [side, limb] = strike.air.split(" ") as [AutoMovieHumanSide, "arm" | "leg"];
      verdicts.push(limb === "arm"
        ? StrikingVerdicts.extended(playback, `${label} thrown out in full`, strike.performer, side, impact)
        : StrikingVerdicts.raised(playback, `${label} above the hips`, strike.performer, side, impact));
    }
  }
  for (const promise of s.promises ?? []) verdicts.push(judgeMotionFeaturePromise(motion, reader, promise, ids));
  if (s.late !== undefined) {
    const { result } = FamilyCaseKit.prepare(compiler, stage(s.late), request);
    verdicts.push(StrikingEventVerdicts.lateCut("a cut past the chamber is refused", result.success ? null : result.errors));
  }

  return FamilyCaseKit.figures(compiler, reader, bodies, {
    name,
    times: orderTimes(times),
    trails,
    verdicts,
    diagnostics: [...found, ...warnings],
    metrics: s.b === undefined ? {} : { partner, gap: s.gap },
  });
}

/** The striking bone's displayed path over its action. */
function trail(
  reader: IAutoMoviePerformanceReader,
  strike: strikingScenarios.IStrike,
  action: IAutoMoviePerformanceReader.IAction,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  const count = Math.ceil((action.interval.end - action.entry) * 48);
  for (let i = 0; i <= count; ++i) {
    const filmSecond = Math.min(action.entry + i / 48, action.interval.end);
    const sample = requireValue(reader.read({ filmSecond }));
    const frame = sample.performers.find((row) => row.id === strike.performer)?.frames.find(
      (row) => row.type === "joint" && row.path.length === 1 && row.path[0] === strike.bone,
    );
    if (frame === undefined) throw new Error(`No ${strike.bone} frame at ${filmSecond} s.`);
    points.push(frame.world.translation);
  }
  return points;
}
