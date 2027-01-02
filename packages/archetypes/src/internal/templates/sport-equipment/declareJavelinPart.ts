import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const UNITS = {
  length: "m", diameter: "m", balance: "m", cordWidth: "m", headLength: "m",
  tip: "m", nose: "", headEnd: "", front: "", rear: "", tail: "", end: "m", mass: "kg",
} as const;
type Dim = keyof typeof UNITS;

/** How far from either end the rule gauges the taper, metres. */
const GAUGE = 0.15;

/** Mass shares of head, forward shaft and tail. */
const SHARES = { head: 0.2, shaft: 0.37, tail: 0.43 } as const;

/** Declare a javelin as a gauged three-section tapered shaft, steel head and wound cord grip along +Y. */
export function declareJavelinPart(input: {
  readonly kind?: "men" | "women";
  readonly length?: M;
  readonly diameter?: M;
  readonly balance?: M;
  readonly cordWidth?: M;
  readonly headLength?: M;
  readonly tip?: M;
  readonly nose?: M;
  readonly headEnd?: M;
  readonly front?: M;
  readonly rear?: M;
  readonly tail?: M;
  readonly end?: M;
  readonly cordThickness?: M;
  readonly massKg?: M;
  readonly material?: string;
  readonly colors?: Readonly<Partial<Record<"head" | "shaft" | "cord", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "men";
  const length = input.length ?? (kind === "men" ? 2.65 : 2.25);
  const diameter = input.diameter ?? (kind === "men" ? 0.0275 : 0.0225);
  const balance = input.balance ?? (kind === "men" ? 0.98 : 0.86);
  const headLength = input.headLength ?? 0.29;
  const cordWidth = input.cordWidth ?? (kind === "men" ? 0.155 : 0.145);
  const tipD = input.tip ?? 0.003;
  const noseShare = input.nose ?? 0.7;
  const headEndShare = input.headEnd ?? 0.79;
  const frontShare = input.front ?? 0.89;
  const rearShare = input.rear ?? 0.93;
  const tailShare = input.tail ?? 0.5;
  const endD = input.end ?? 0.006;
  const massKg = input.massKg ?? (kind === "men" ? 0.8 : 0.6);
  const fixed: Partial<Record<Dim, number>> = {};
  const addNum = (key: Dim, value: M | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  addNum("length", length);
  addNum("diameter", diameter);
  addNum("balance", balance);
  addNum("cordWidth", cordWidth);
  addNum("headLength", headLength);
  addNum("tip", tipD);
  addNum("nose", noseShare);
  addNum("headEnd", headEndShare);
  addNum("front", frontShare);
  addNum("rear", rearShare);
  addNum("tail", tailShare);
  addNum("end", endD);
  addNum("mass", massKg);
  const shareLimit = AutoMovieArchetypeDraw.limitRange<Dim>("", 0, 1, "The shaft is thickest at its grip.", { open: "minimum", required: true });
  const draw = AutoMovieArchetypeDraw.draw<Dim>({
    family: "javelin",
    units: UNITS,
    fixed,
    limits: {
      length: AutoMovieArchetypeDraw.limitPositive("m", "The javelin has a length."),
      diameter: AutoMovieArchetypeDraw.limitPositive("m", "The shaft has a thickness."),
      balance: AutoMovieArchetypeDraw.limitPositive("m", "The javelin balances behind its point."),
      mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the javelin."),
      cordWidth: AutoMovieArchetypeDraw.limitPositive("m", "The hand grips the cord."),
      front: shareLimit,
      rear: shareLimit,
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<Dim>({ terms: { headEnd: 1, nose: -1 }, minimum: 0, reason: "The head tapers to its tip." }),
      AutoMovieArchetypeDraw.constraint<Dim>({ terms: { front: 1, headEnd: -1 }, minimum: 0, reason: "The shaft tapers from the grip to the head." }),
      AutoMovieArchetypeDraw.constraint<Dim>({ terms: { rear: 1, tail: -1 }, minimum: 0, reason: "The shaft tapers from the grip to the tail." }),
    ],
  });
  const colors = { head: "#8d9197", shaft: "#c9ccd1", cord: "#2c2f33", ...input.colors };
  const thick = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const cord = AutoMovieArchetypeMeasure.sum([thick, input.cordThickness ?? 0.003]);
  const material = input.material ?? "composite";
  const share = (factor: M) => AutoMovieArchetypeMeasure.product([factor, thick]);
  const head = AutoMovieArchetypeTurned.solid({
    matter: { material: "steel", color: colors.head, weight: { type: "allocated", share: SHARES.head } },
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, tipD]) },
      { y: GAUGE, radius: share(noseShare) },
      { y: headLength, radius: share(headEndShare) },
    ],
  });
  const shaft = AutoMovieArchetypeTurned.solid({
    matter: { material, color: colors.shaft, weight: { type: "allocated", share: SHARES.shaft } },
    stations: [
      { y: headLength, radius: share(headEndShare) },
      { y: AutoMovieArchetypeMeasure.product([0.5, balance]), radius: share(frontShare) },
      { y: balance, radius: thick },
    ],
  });
  const tail = AutoMovieArchetypeTurned.solid({
    matter: { material, color: colors.shaft, weight: { type: "allocated", share: SHARES.tail } },
    stations: [
      { y: balance, radius: thick },
      { y: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([balance, length])]), radius: share(rearShare) },
      { y: AutoMovieArchetypeMeasure.difference(length, GAUGE), radius: share(tailShare) },
      { y: length, radius: AutoMovieArchetypeMeasure.product([0.5, endD]) },
    ],
  });
  const cordLeaf = AutoMovieArchetypeTurned.solid({
    matter: { material: "fabric", color: colors.cord, weight: { type: "drawing" } },
    stations: [
      { y: 0, radius: cord },
      { y: cordWidth, radius: cord },
    ],
    drawing: SPORT_DRAWINGS.javelinCord,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const shaftAt = AutoMovieArchetypeLocalFrame.turns([0, headLength, 0], []);
  const tailAt = AutoMovieArchetypeLocalFrame.turns([0, balance, 0], []);
  const cordAt = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(balance, AutoMovieArchetypeMeasure.product([0.5, cordWidth])), 0], []);
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, balance, 0], SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y),
    length: cordWidth,
    radius: cord,
  });
  const tip = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], SPORT_FRAMES.Y_TO_NEG_Y),
  });
  const frame = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      headMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
      shaftMount: AutoMovieArchetypeLocalFrame.port(shaftAt, "support"),
      tailMount: AutoMovieArchetypeLocalFrame.port(tailAt, "support"),
      cordMount: AutoMovieArchetypeLocalFrame.port(cordAt, "support"),
      balanceAxis: AutoMovieArchetypeLocalFrame.port(tailAt, "support"),
      grip: AutoMovieArchetypeLocalFrame.port(grip.frame, "support"),
      tip: AutoMovieArchetypeLocalFrame.port(tip.frame, "support"),
    },
    { grip, tip },
  );
  return AutoMovieArchetypePart.assemble({
    draw,
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      head: AutoMovieArchetypePart.use(head),
      shaft: AutoMovieArchetypePart.use(shaft),
      tail: AutoMovieArchetypePart.use(tail),
      cord: AutoMovieArchetypePart.use(cordLeaf),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      tail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "tailMount"), AutoMovieArchetypePart.ref("tail", "base")),
      cord: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "cordMount"), AutoMovieArchetypePart.ref("cord", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    balance: { at: AutoMovieArchetypePart.ref("frame", "balanceAxis"), against: ["head", "shaft"] },
    totalKg: massKg,
  });
}
