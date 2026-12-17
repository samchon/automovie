import {
  AutoMovieCoreEnvelope,
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandClear,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandStarField,
} from "@automovie/interface";

import type { AutoMovieHumanHandStar } from "../../../generation/hand/palm/AutoMovieHumanHandStar";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanHandDigitLawDigit } from "../../digit/hand-digit-law/humanHandDigitLawDigit";
import { humanHandDigitLawLineTangent } from "../../digit/hand-digit-law/humanHandDigitLawLineTangent";
import { humanHandStar } from "../hand-star/humanHandStar";
import { humanHandStarPreparePalm } from "../hand-star/humanHandStarPreparePalm";
import { humanHandStarSlice } from "../hand-star/humanHandStarSlice";
import { humanHandStarWholeSkin } from "../hand-star/humanHandStarWholeSkin";
import { HUMAN_HAND_VECTOR_TWO_PI } from "../hand-vector/HUMAN_HAND_VECTOR_TWO_PI";
import { humanHandVectorSoftMax } from "../hand-vector/humanHandVectorSoftMax";
import { humanHandWebArcPoints } from "../hand-web/humanHandWebArcPoints";
import { humanHandWebCrestOf } from "../hand-web/humanHandWebCrestOf";
import { humanHandWebFirstOf } from "../hand-web/humanHandWebFirstOf";
import { humanHandWebRootOf } from "../hand-web/humanHandWebRootOf";
import type { IHumanHandBranch } from "./IHumanHandBranch";
import { humanHandFormOmega } from "./humanHandFormOmega";
import { humanHandThenarRadius } from "./humanHandThenarRadius";
import { readHumanHandBranch } from "./readHumanHandBranch";
import { readHumanPalmRings } from "./readHumanPalmRings";

/** Prepare the fixed hand form for one construction. */
export function humanHandForm(): IAutoMovieHumanHandForm {
  const OWN_FADE: number = 0.6; // Radians for the palm-to-thumb handover.
  const CREASE_PHASES: number = 256;
  const OUTWARD_STEP: number = 0.05; // Parent tangent step, mm.
  const prior: IAutoMovieHumanArmPrior.IHandPrior =
    HUMAN_ARM_PRIOR_PRIOR.hand;
  const whole: IAutoMovieHumanHandStarField = humanHandStar({
    series: prior.whole.series,
    stations: prior.whole.stations.slice(),
  });
  const palm: IAutoMovieHumanHandStarField = humanHandStar({
    series: prior.palm.series,
    stations: prior.palm.stations.slice(),
  });
  const bowl: number = humanHandFormOmega();
  function wrap(t: number): number {
    return (
      ((t % HUMAN_HAND_VECTOR_TWO_PI) +
        HUMAN_HAND_VECTOR_TWO_PI) %
      HUMAN_HAND_VECTOR_TWO_PI
    );
  }

  // The arm's last ring: the palm's star and the thenar's ellipse, which cross
  // at the branch's two ends. Each keeps its own skin outside the other.
  const thenar: IAutoMovieHumanArmPrior.IThenar = prior.thenar;
  const { enter, leave, first, last, seat, fromAngle, turn, radii }: IHumanHandBranch =
    readHumanHandBranch(humanHandStarSlice(palm, prior.branch), thenar);
  function ringAt(phi: number): AutoMovieVector3Tuple {
    const x: number = (wrap(phi) / HUMAN_HAND_VECTOR_TWO_PI) * radii.length;
    const i: number = Math.floor(x) % radii.length;
    const f: number = x - Math.floor(x);
    const r: number =
      radii[i]! + f * (radii[(i + 1) % radii.length]! - radii[i]!);
    return [
      prior.branch,
      seat[0] + r * Math.cos(phi),
      seat[1] + r * Math.sin(phi),
    ];
  }

  const palmArc: number = enter - leave;
  function lengthOf(read: (f: number) => AutoMovieVector3Tuple): number {
    let sum: number = 0;
    let previous: AutoMovieVector3Tuple = read(0);
    for (let i: number = 1; i <= 256; i++) {
      const p: AutoMovieVector3Tuple = read(i / 256);
      sum += AutoMovieCoreSolidVector.norm(
        AutoMovieCoreSolidVector.sub(p, previous),
      );
      previous = p;
    }
    return sum;
  }
  const palmReader: AutoMovieHumanHandStar.IPalm =
    humanHandStarPreparePalm(palm);
  function palmAt(f: number): AutoMovieVector3Tuple {
    const q: AutoMovieVector3Tuple = palmReader.skin(
      prior.branch,
      leave - f * (HUMAN_HAND_VECTOR_TWO_PI - palmArc),
    );
    const phi: number = Math.atan2(q[2] - seat[1], q[1] - seat[0]);
    const r: number = humanHandVectorSoftMax(
      Math.hypot(q[1] - seat[0], q[2] - seat[1]),
      humanHandThenarRadius(seat, thenar, phi),
      thenar.soft,
    );
    return [
      prior.branch,
      seat[0] + r * Math.cos(phi),
      seat[1] + r * Math.sin(phi),
    ];
  }
  const thenarLength: number = lengthOf((f: number): AutoMovieVector3Tuple =>
    ringAt(fromAngle + f * turn),
  );
  const palmLength: number = lengthOf(palmAt);
  const inner: number =
    (HUMAN_HAND_VECTOR_TWO_PI * thenarLength) /
    (thenarLength + palmLength);
  const middlePhase: number = bowl - (enter + leave) / 2;
  const palmar: number = wrap(middlePhase - inner / 2);
  const dorsal: number = wrap(middlePhase + inner / 2);
  const bridge: [number, number] = [last[0] - first[0], last[1] - first[1]];
  const bridgeLength: number = Math.hypot(bridge[0], bridge[1]);
  const lineAlong: [number, number] = [
    bridge[0] / bridgeLength,
    bridge[1] / bridgeLength,
  ];
  function armRing(t: number): AutoMovieVector3Tuple {
    const along: number = wrap(t - palmar);
    const p: AutoMovieVector3Tuple =
      along >= inner
        ? palmAt((along - inner) / (HUMAN_HAND_VECTOR_TWO_PI - inner))
        : ringAt(fromAngle + (turn * along) / inner);
    const db: number = p[1] - seat[0];
    const dc: number = p[2] - seat[1];
    const y: number = db * lineAlong[0] + dc * lineAlong[1];
    const x: number = db * lineAlong[1] - dc * lineAlong[0];
    const g: number =
      thenar.valley *
      Math.exp(
        -0.5 * (x / thenar.valleyWidth) ** 2 -
          0.5 * (y / thenar.valleySpan) ** 2,
      );
    return [
      p[0],
      seat[0] + x * lineAlong[1] + y * (1 - g) * lineAlong[0],
      seat[1] - x * lineAlong[0] + y * (1 - g) * lineAlong[1],
    ];
  }

  // Web phases on the palm's last ring: its back runs with phase from the
  // thumb's side, its front back again.
  const toward: number = palmReader.span;
  function fingerRing(t: number): AutoMovieVector3Tuple {
    return palmReader.point(1, -t);
  }
  function column(b: number, from: number, to: number): number {
    let lo: number = from;
    let hi: number = to;
    const rising: boolean = fingerRing(to)[1] > fingerRing(from)[1];
    for (let i: number = 0; i < 40; i++) {
      const mid: number = (lo + hi) / 2;
      if (fingerRing(mid)[1] < b === rising) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  const back: number[] = prior.webs.map(
    (w: IAutoMovieHumanArmPrior.IWeb): number => column(w.b, 0, Math.PI),
  );
  const front: number[] = prior.webs.map(
    (w: IAutoMovieHumanArmPrior.IWeb): number =>
      column(w.b, Math.PI, HUMAN_HAND_VECTOR_TWO_PI),
  );
  const arcs: [number, number][][] = [
    [[palmar, dorsal]],
    [[front[0]!, back[0]!]],
    [
      [back[0]!, back[1]!],
      [front[1]!, front[0]!],
    ],
    [
      [back[1]!, back[2]!],
      [front[2]!, front[1]!],
    ],
    [[back[2]!, front[2]!]],
  ];
  const digits: IAutoMovieHumanHandDigit[] = prior.digits.map(
    (
      d: IAutoMovieHumanArmPrior.IDigit,
      i: number,
    ): IAutoMovieHumanHandDigit =>
      i === 0
        ? humanHandDigitLawDigit(
            d,
            humanHandWebRootOf(d.order, arcs[0]!, armRing),
            {
              centre: [prior.branch, thenar.b, thenar.c],
              width: thenar.width,
              depth: thenar.depth,
            },
          )
        : humanHandDigitLawDigit(
            d,
            humanHandWebRootOf(d.order, arcs[i]!, fingerRing),
          ),
  );
  const smooth = AutoMovieCoreEnvelope.prepareSmooth();
  function opening(a: number, t: number): AutoMovieVector3Tuple {
    const along: number = wrap(t - palmar);
    const own: number =
      along < inner
        ? smooth(along / OWN_FADE) * smooth((inner - along) / OWN_FADE)
        : 0;
    const line: AutoMovieVector3Tuple = humanHandDigitLawLineTangent(
      digits[0]!,
      0.1,
    );
    const here: AutoMovieVector3Tuple = palmReader.skin(a, bowl - t);
    const there: AutoMovieVector3Tuple = palmReader.skin(
      prior.branch,
      bowl - t,
    );
    const run: number = a - prior.branch;
    const ring: AutoMovieVector3Tuple = armRing(t);
    return [
      a,
      ring[1] +
        (1 - own) * (here[1] - there[1]) +
        (own * run * line[1]) / line[0],
      ring[2] +
        (1 - own) * (here[2] - there[2]) +
        (own * run * line[2]) / line[0],
    ];
  }

  // Every child's first own section stands past its arcs of its parent's ring
  // and its webs' crests, each read with the parent's own surface there, so
  // every column of the webs descends from the ring to the child.
  function armOutward(t: number): AutoMovieVector3Tuple {
    return AutoMovieCoreVector3.normalizeTuple(
      AutoMovieCoreSolidVector.sub(
        opening(prior.branch, t),
        opening(prior.branch - OUTWARD_STEP, t),
      ),
    );
  }
  function palmOutward(t: number): AutoMovieVector3Tuple {
    return AutoMovieCoreVector3.normalizeTuple(
      AutoMovieCoreSolidVector.sub(
        fingerRing(t),
        palmReader.point(1 - OUTWARD_STEP / toward, -t),
      ),
    );
  }
  const thumbCrest: IAutoMovieHumanHandClear = humanHandWebCrestOf(
    armRing,
    armOutward,
    palmar,
    dorsal,
  );
  const crests: IAutoMovieHumanHandClear[] = prior.webs.map(
    (_: IAutoMovieHumanArmPrior.IWeb, i: number): IAutoMovieHumanHandClear =>
      humanHandWebCrestOf(fingerRing, palmOutward, back[i]!, front[i]!),
  );
  const webs: IAutoMovieHumanHandClear[][] = [
    [thumbCrest],
    [crests[0]!],
    [crests[0]!, crests[1]!],
    [crests[1]!, crests[2]!],
    [crests[2]!],
  ];
  digits.forEach((d: IAutoMovieHumanHandDigit, i: number): void => {
    d.clear = [
      ...humanHandWebArcPoints(
        i === 0 ? armRing : fingerRing,
        arcs[i]!,
      ),
      ...webs[i]!,
    ];
    d.first = humanHandWebFirstOf(d, d.clear);
  });

  // The palm from past the thumb's web to the finger roots, each section the
  // palm's own skin: every point to clear has the section's nearest point past
  // it along the hand.
  const palmClear: IAutoMovieHumanHandClear[] = [
    ...humanHandWebArcPoints(armRing, [[dorsal, palmar]]),
    thumbCrest,
  ];
  const palmRings: AutoMovieVector3Tuple[][] = readHumanPalmRings(
    prior,
    palmReader,
    palmClear,
  );
  const creaseRing: AutoMovieVector3Tuple[] = Array.from(
    { length: CREASE_PHASES },
    (_: unknown, i: number): AutoMovieVector3Tuple =>
      humanHandStarWholeSkin(
        whole,
        prior.crease,
        (HUMAN_HAND_VECTOR_TWO_PI * i) / CREASE_PHASES,
      ),
  );
  return {
    whole,
    palm,
    opening,
    palmRings,
    digits,
    crests: crests.map((c: IAutoMovieHumanHandClear): AutoMovieVector3Tuple => c.point),
    creaseCentre: [0, 1, 2].map(
      (k: number): number =>
        creaseRing.reduce((s: number, p: AutoMovieVector3Tuple): number => s + p[k]!, 0) /
        creaseRing.length,
    ) as AutoMovieVector3Tuple,
    events: [
      {
        parent: "hand.{side}.1",
        splits: prior.digits.slice(1).map(
          (
            d: IAutoMovieHumanArmPrior.IDigit,
            i: number,
          ): IAutoMovieHumanHandForm.ISplit => ({
            child: d.name,
            arcs: arcs[i + 1]!,
          }),
        ),
      },
      {
        parent: "arm.{side}",
        splits: [
          { child: prior.digits[0]!.name, arcs: [[palmar, dorsal]] },
          { child: "hand.{side}.1", arcs: [[dorsal, palmar]] },
        ],
      },
    ],
  };
}
