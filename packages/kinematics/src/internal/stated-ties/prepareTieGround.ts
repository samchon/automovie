import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { landingLinks } from "../frame-reading/landingLinks";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMeasuringGround } from "../statement-measuring/IMeasuringGround";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { framesOfAsk } from "../statement-measuring/framesOfAsk";
import { innerFrames } from "../statement-measuring/innerFrames";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IStatedTie } from "./IStatedTie";
import type { ITieGround } from "./ITieGround";
import { askTie } from "./askTie";
import { resolveTie } from "./resolveTie";

/**
 * Prepare the timestamp-invariant topology of a stated coupling once so repeated
 * tie samples do not rebuild `resolveTie`, `askSurfaces`, `innerFrames` or sweep plans.
 *
 * @param weigh Weighs the links of each rig for whoever asks beside this tie.
 */
export function prepareTieGround(
  staging: IAutoMovieResolvedStaging,
  number: number,
  weigh: ITieGround["weigh"] = prepareWeights(),
): ITieGround | null {
  const resolved: IAutoMovieResolvedStatement | undefined =
    staging.statements[number];
  if (resolved === undefined || resolved.statement.type !== "coupling")
    return null;
  const findings: StagedFinding[] = [];
  // An inactive tie resolves the same members and surfaces without engaging a law.
  const [ask] = askTie(
    {
      staging,
      tied: [
        {
          statement: number,
          state: { engaged: false, at: 0, caught: null },
          values: new Float64Array(0),
        },
      ],
    },
    number,
    resolved.statement,
    findings,
  );
  const valid: boolean = ask?.type === "tie";
  const tie: IStatedTie = ask?.type === "tie"
    ? ask.tie
    : resolveTie(staging, { ...resolved, statement: resolved.statement });
  const holds: Extract<StatementAsk, { readonly type: "tie" }>["holds"] =
    ask?.type === "tie" ? ask.holds : [];
  const frames: readonly IAutoMovieResolvedFrame[] = valid
    ? holds.flatMap((one) => framesOfAsk(one.ask))
    : [];
  const held: readonly IAutoMovieResolvedFrameDerived[] = valid
    ? innerFrames(frames, "held")
    : [];
  let hasMassFrames: boolean = false;
  const detectMass = (list: readonly IAutoMovieResolvedFrame[]): void => {
    for (let i: number = 0; i < list.length; ++i) {
      const frame = list[i]!;
      if (frame.type !== "derived") continue;
      if (frame.rule.type === "mass") {
        hasMassFrames = true;
        return;
      }
      detectMass(frame.of);
      if (hasMassFrames) return;
    }
  };
  detectMass(frames);
  if (!hasMassFrames && held.length > 0) {
    for (let i: number = 0; i < held.length && !hasMassFrames; ++i)
      detectMass(held[i]!.of);
  }

  const staticSweepRead: Map<number, Set<number>> = new Map();
  const addLink = (body: number, link: number): void => {
    let own: Set<number> | undefined = staticSweepRead.get(body);
    if (own === undefined) {
      own = new Set();
      staticSweepRead.set(body, own);
    }
    own.add(link);
  };
  const visitSweepFrame = (frame: IAutoMovieResolvedFrame): void => {
    if (frame.type === "fixed" && frame.body >= 0)
      addLink(frame.body, frame.link);
    if (
      frame.type !== "derived" ||
      frame.rule.type === "held" ||
      frame.rule.type === "delayed" ||
      frame.rule.type === "base"
    )
      return;
    for (const [body, link] of landingLinks(frame, staging.bodies))
      addLink(body, link);
    for (let i: number = 0; i < frame.of.length; ++i)
      visitSweepFrame(frame.of[i]!);
  };
  for (let i: number = 0; i < frames.length; ++i) visitSweepFrame(frames[i]!);

  let staticSweepPlan: (IMeasuringGround.ISweepBody | undefined)[] | null = null;
  if (!hasMassFrames) {
    staticSweepPlan = new Array(staging.bodies.length);
    for (let body: number = 0; body < staging.bodies.length; ++body) {
      const own: ReadonlySet<number> | undefined = staticSweepRead.get(body);
      if (own === undefined || own.size === 0) continue;
      staticSweepPlan[body] = {
        asked: Int32Array.from(own).sort((a: number, b: number): number => a - b),
        wantsMass: false,
      };
    }
  }

  return {
    statement: number,
    valid,
    tie,
    holds,
    findings,
    frames,
    held,
    hasMassFrames,
    staticSweepRead,
    staticSweepPlan,
    weigh,
  };
}
