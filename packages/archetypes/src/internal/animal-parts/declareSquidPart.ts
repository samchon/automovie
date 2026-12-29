import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { statedCounts } from "../part-templates/statedCounts";
import { partPort } from "../part-templates/partPort";
import { SQUID_COLORS } from "../squid-geometry/SQUID_COLORS";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative squid assembly with mantle, contraction channel, hinged lateral fins,
 * head, eyes, funnel, trailing arms, and paired tentacles.
 *
 * Declares all structural joins directly without computing interpenetration overlap depths
 * (remediating legacy H4).
 */
export function declareSquidPart(input: {
  readonly mantleLength?: PartMeasure;
  readonly mantleDiameter?: PartMeasure;
  readonly finSpan?: PartMeasure;
  readonly armLength?: PartMeasure;
  readonly tentacleLength?: PartMeasure;
  readonly arms?: number;
  readonly finBeat?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const mantleLength = input.mantleLength ?? 0.3;
  const mantleDiameter = input.mantleDiameter ?? 0.08;
  const finSpan = input.finSpan ?? 0.14;
  const armLength = input.armLength ?? 0.18;
  const tentacleLength = input.tentacleLength ?? 0.32;
  const counts = {
    arms: { count: input.arms ?? 8, least: 0, reason: "The tentacles remain without arms." },
  };
  const armCount: number = builtCount(counts.arms.count, counts.arms.least);
  const finBeat = input.finBeat ?? 35;
  const massKg: number = input.massKg ?? 0.45;
  const material: string = input.material ?? "skin";

  const mantleR = scaled(0.5, mantleDiameter);
  const headR = scaled(0.45, mantleDiameter);
  const finWidth = scaled(0.5, finSpan);
  const finLen = scaled(0.35, mantleLength);
  const finThick = scaled(0.08, mantleDiameter);
  const negBeat = scaled(-1, finBeat);

  const root = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    mantleAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
    headMount: partPort([0, 0, scaled(-0.5, headR)], "support", PART_FRAMES.IDENTITY),
  });

  const mantle: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: mantleR, inner: scaled(0.8, mantleR) },
          { y: scaled(0.5, mantleLength), outer: mantleR, inner: 0 },
          { y: mantleLength, outer: scaled(0.15, mantleR), inner: 0 },
        ],
      },
      material,
      color: SQUID_COLORS.body,
      weight: { type: "allocated", share: 0.5 },
    },
    ports: {
      opening: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      // The two half-spans meet along the mantle axis. Rotate the right fin about
      // the normal to its face so both its reach and its hinge change direction.
      leftFinRoot: partPort([0, scaled(0.75, mantleLength), 0], "support"),
      rightFinRoot: partPort([0, scaled(0.75, mantleLength), 0], "support", [0, 0, 1, 0]),
    },
    drawing:
      input.drawing ??
      turnedForm([
        [0.86, 0],
        [1, 0.25],
        [0.95, 0.55],
        [0.65, 0.82],
        [0.15, 1],
      ]),
  });

  const headPorts: Record<string, ReturnType<typeof partPort>> = {
    front: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftTentacleRoot: partPort([scaled(0.45, headR), 0, scaled(-1, headR)], "support", PART_FRAMES.Y_TO_POS_X),
    rightTentacleRoot: partPort([scaled(-0.45, headR), 0, scaled(-1, headR)], "support", PART_FRAMES.Y_TO_POS_X),
  };
  const armRing: readonly (readonly [number, number])[] = [
    [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5],
    [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35],
  ];
  for (let i: number = 0; i < armCount; i += 1) {
    const [ox, oy] = armRing[i % armRing.length]!;
    headPorts[`arm${i + 1}Root`] = partPort(
      [scaled(ox, headR), scaled(oy, headR), scaled(-1, headR)],
      "support",
      PART_FRAMES.Y_TO_POS_X,
    );
  }

  const head: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "sphere", radius: headR },
      material,
      color: SQUID_COLORS.body,
      weight: { type: "allocated", share: 0.16 },
    },
    ports: headPorts,
  });

  const makeFin = (): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: finWidth, height: finLen, depth: finThick },
        material,
        color: SQUID_COLORS.body,
        weight: { type: "allocated", share: 0.05 },
      },
      ports: {
        root: partPort([scaled(-0.5, finWidth), 0, 0], "base"),
        tip: partPort([scaled(0.5, finWidth), 0, 0], "support"),
      },
      drawing: APPARATUS_DRESSES.sheetZ,
    });

  const makeLimb = (len: PartMeasure, radius: PartMeasure, share: number): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius, inner: 0 },
            { y: len, outer: scaled(0.4, radius), inner: 0 },
          ],
        },
        material,
        color: SQUID_COLORS.limbs,
        weight: { type: "allocated", share },
      },
      ports: {
        root: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X_ROLL),
        tip: partPort([0, len, 0], "support"),
      },
    });

  const uses: Record<string, IAutoMoviePartUse> = {
    root: A.use(root),
    mantle: A.use(mantle),
    head: A.use(head),
    leftFin: A.use(makeFin()),
    rightFin: A.use(makeFin()),
    leftTentacle: A.use(makeLimb(tentacleLength, scaled(0.12, mantleDiameter), 0.04)),
    rightTentacle: A.use(makeLimb(tentacleLength, scaled(0.12, mantleDiameter), 0.04)),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    mantleMount: A.fixed(A.ref("root", "mantleAxis"), A.ref("mantle", "opening")),
    headMount: A.fixed(A.ref("root", "headMount"), A.ref("head", "front")),
    leftFin: A.hinge(A.ref("mantle", "leftFinRoot"), A.ref("leftFin", "root"), [negBeat, finBeat]),
    rightFin: A.hinge(A.ref("mantle", "rightFinRoot"), A.ref("rightFin", "root"), [negBeat, finBeat]),
    leftTentacle: A.hinge(A.ref("head", "leftTentacleRoot"), A.ref("leftTentacle", "root"), "endless"),
    rightTentacle: A.hinge(A.ref("head", "rightTentacleRoot"), A.ref("rightTentacle", "root"), "endless"),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    contraction: { channel: "contraction" },
    leftFin: { joint: "leftFin" },
    rightFin: { joint: "rightFin" },
    leftTentacle: { joint: "leftTentacle" },
    rightTentacle: { joint: "rightTentacle" },
  };

  const ports: Record<string, IAutoMoviePartRef> = {
    base: A.ref("root", "base"),
    leftFinTip: A.ref("leftFin", "tip"),
    rightFinTip: A.ref("rightFin", "tip"),
    leftTentacleTip: A.ref("leftTentacle", "tip"),
    rightTentacleTip: A.ref("rightTentacle", "tip"),
  };
  const pairs: [string, string][] = [
    ["leftFin", "rightFin"],
    ["leftTentacle", "rightTentacle"],
  ];
  let paired = true;
  for (let i: number = 1; i <= armCount; i += 1) {
    const key: string = `arm${i}`;
    uses[key] = A.use(makeLimb(armLength, scaled(0.14, mantleDiameter), 0.16 / armCount));
    joins[key] = A.hinge(A.ref("head", `${key}Root`), A.ref(key, "root"), "endless");
    controls[key] = { joint: key };
    ports[`${key}Tip`] = A.ref(key, "tip");
    const [across] = armRing[(i - 1) % armRing.length]!;
    if (across < 0) pairs.push([`arm${i - 1}`, key]);
    else if (across > 0 && i === armCount) paired = false;
  }

  const assembly: IAutoMoviePartAssembly = A.assemble({
    base: "root",
    uses,
    joins,
    ports,
    controls,
    totalKg: massKg,
    rig: {
      channels: [
        { id: "contraction", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
      ],
      ...(paired ? { symmetries: [declareMirrorSymmetry(pairs)] } : {}),
    },
  });
  return statedCounts(assembly, "squid", counts);
}
