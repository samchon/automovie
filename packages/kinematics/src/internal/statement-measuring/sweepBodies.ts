import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import { landingLinks } from "../frame-reading/landingLinks";
import { massGroup } from "../frame-reading/massGroup";
import { sweepTree } from "../tree-sweep/sweepTree";
import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";

/**
 * Sweep each body of a pose once, for all links that some frames and pairs of solids read.
 *
 * Frames that are read from another moment or from the bases alone are left out. A body whose
 * common mass is not known is swept without it, so that its frames still have their places.
 * Whoever reads the mass tells what is missing.
 *
 * @param velocities Whether links get the velocities of a pose that has rates. Those of a body with
 *   unknowns come from its columns, because only a part of its freedoms may be known.
 * @param derivativeBodies Bodies with unknowns. Only their links need a column for each freedom.
 * @param knownMasses Optional read-only table of precomputed link masses per body index.
 * @param plan Optional precomputed per-body link lists and mass flags (must match current `asks`).
 * @param asks Optional statement asks to traverse directly without allocating intermediate frame arrays.
 */
export function sweepBodies(
  { bodies, relations }: Pick<IFrameScene, "bodies" | "relations">,
  pose: IAutoMovieResolvedPose,
  frames: readonly IAutoMovieResolvedFrame[],
  solids: AutoMovieKinematicsStatementMeasuring.ISolids | null,
  velocities: boolean,
  derivativeBodies: ReadonlySet<number> | null,
  knownMasses?: ReadonlyMap<number, readonly IAutoMovieRigMass[]>,
  plan?: readonly (IMeasuringGround.ISweepBody | undefined)[],
  asks?: ReadonlyMap<number, readonly StatementAsk[]>,
): ISweptBodies {
  const bodyCount: number = bodies.length;
  let masks: (Uint8Array | undefined)[] | null = null;
  let counts: Int32Array | null = null;
  let wantsMassFlag: Uint8Array | null = null;
  if (plan === undefined) {
    masks = new Array(bodyCount);
    counts = new Int32Array(bodyCount);
    wantsMassFlag = new Uint8Array(bodyCount);
    const add = (body: number, link: number): void => {
      let mask: Uint8Array | undefined = masks![body];
      if (mask === undefined) {
        mask = new Uint8Array(bodies[body]!.rig.links.length);
        masks![body] = mask;
      }
      if (mask[link] === 0) {
        mask[link] = 1;
        counts![body] = counts![body]! + 1;
      }
    };
    const visit = (frame: IAutoMovieResolvedFrame): void => {
      if (frame.type === "fixed" && frame.body >= 0)
        add(frame.body, frame.link);
      if (
        frame.type !== "derived" ||
        frame.rule.type === "held" ||
        frame.rule.type === "delayed" ||
        frame.rule.type === "base"
      )
        return;
      if (frame.rule.type === "mass")
        for (const body of massGroup(relations, frame.bodies))
          wantsMassFlag![body] = 1;
      for (const [body, link] of landingLinks(frame, bodies)) add(body, link);
      for (let i: number = 0; i < frame.of.length; ++i) visit(frame.of[i]!);
    };
    for (let i: number = 0; i < frames.length; ++i) visit(frames[i]!);
    if (asks !== undefined) {
      const visitAsk = (ask: StatementAsk): void => {
        switch (ask.type) {
          case "hold":
            visit(ask.a);
            visit(ask.b);
            break;
          case "place":
            visit(ask.frame);
            visit(ask.in);
            break;
          case "tie":
            for (let h: number = 0; h < ask.holds.length; ++h)
              visitAsk(ask.holds[h]!.ask);
            break;
          case "measure":
            if (ask.reader.type !== "coordinate") {
              visit(ask.reader.from);
              visit(ask.reader.to);
            }
            break;
          case "seen":
            visit(ask.base);
            for (let p: number = 0; p < ask.parts.length; ++p)
              visit(ask.parts[p]!.frame);
            break;
          case "comfort":
          case "solids":
          case "values":
            break;
        }
      };
      for (const list of asks.values())
        for (let i: number = 0; i < list.length; ++i) visitAsk(list[i]!);
    }
    if (solids !== null) {
      for (let body: number = 0; body < solids.first.length; ++body) {
        const first: number = solids.first[body]!;
        if (first < 0) continue;
        const limit: number = first + bodies[body]!.rig.links.length;
        for (let i: number = 0; i < solids.pairs.length; ++i) {
          const { a, b } = solids.pairs[i]!.pair;
          if (a >= first && a < limit) add(body, a - first);
          if (b >= first && b < limit) add(body, b - first);
        }
      }
    }
  }

  const links: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = new Array(
    bodyCount,
  ).fill(null);
  const moves: Map<number, ReadonlyMap<number, Float64Array>> = new Map();
  for (let b: number = 0; b < pose.bodies.length; ++b) {
    const one: IAutoMovieResolvedPose.IBody = pose.bodies[b]!;
    let asked: Int32Array;
    let wantsMass: boolean;
    if (plan !== undefined) {
      const entry = plan[one.body];
      if (entry === undefined) continue;
      asked = entry.asked;
      wantsMass = entry.wantsMass;
    } else {
      const count: number = counts![one.body]!;
      wantsMass = wantsMassFlag![one.body] === 1;
      if (count === 0 && !wantsMass) continue;
      asked = new Int32Array(count);
      if (count > 0) {
        const mask: Uint8Array = masks![one.body]!;
        let pos: number = 0;
        for (let link: number = 0; link < mask.length; ++link)
          if (mask[link] === 1) asked[pos++] = link;
      }
    }
    const wantsDerivatives: boolean = derivativeBodies?.has(one.body) === true;
    const rig = bodies[one.body]!.rig;
    const precomputed: readonly IAutoMovieRigMass[] | undefined =
      wantsMass ? knownMasses?.get(one.body) : undefined;
    const sweep = (
      mass: boolean,
    ): IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> => sweepTree(
      {
        rig,
        pose: one,
        ...(mass && precomputed !== undefined ? { masses: precomputed } : {}),
        want: {
          links: asked,
          ...(wantsDerivatives ? { derivatives: asked } : {}),
          mass,
          velocities: velocities && !wantsDerivatives && one.velocity !== null && one.rates !== null,
        },
      },
    );
    const swept: AutoMovieKinematicsTreeSweep.ISweep | null = (wantsMass ? sweep(true).value : null) ??
      sweep(false).value;
    if (swept === null) continue;
    links[one.body] = swept;
    if (wantsDerivatives && swept.derivatives !== null) {
      const bodyMoves: Map<number, Float64Array> = new Map();
      for (let i: number = 0; i < asked.length; ++i)
        bodyMoves.set(asked[i]!, swept.derivatives[i]!);
      moves.set(one.body, bodyMoves);
    }
  }
  return { links, moves };
}

/** What the bodies of one pose give to the frames that are read there. */
interface ISweptBodies {
  readonly links: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[];
  readonly moves: IMeasuringScene["moves"];
}
