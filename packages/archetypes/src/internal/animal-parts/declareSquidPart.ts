import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
} from "@automovie/interface";

import type { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeChain as Chain } from "../../templates/AutoMovieArchetypeChain";
import type { IMountedPart } from "../templates/IMountedPart";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { bearingPoint } from "../part-templates/bearingPoint";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { SQUID_BUILD } from "../squid-geometry/SQUID_BUILD";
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
export function declareSquidPart(
  input: AutoMovieArchetypeSquid.IPartParams = {},
): IAutoMoviePartAssembly {
  const mantleLength = input.mantleLength ?? 0.3;
  const mantleDiameter = input.mantleDiameter ?? 0.08;
  const finSpan = input.finSpan ?? 0.14;
  const armLength = input.armLength ?? 0.18;
  const tentacleLength = input.tentacleLength ?? 0.32;
  const finBeat = input.finBeat ?? 35;
  const massKg = input.massKg ?? 0.45;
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

  const closedR = M.times(M.less(1, SQUID_BUILD.jet), mantleR);
  const mantleShape = (radius: PartMeasure) => ({
    type: "tube" as const,
    stations: [
      { y: 0, outer: radius, inner: scaled(0.8, radius) },
      { y: scaled(0.5, mantleLength), outer: radius, inner: 0 },
      { y: mantleLength, outer: scaled(0.15, radius), inner: 0 },
    ],
  });
  const mantle: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: mantleShape(mantleR),
      material,
      color: SQUID_COLORS.body,
      weight: { type: "allocated", share: 0.5 },
    },
    ports: {
      opening: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      margin: partPort([mantleR, 0, 0], "support"),
      // The two half-spans meet along the mantle axis. Rotate the right fin about
      // the normal to its face so both its reach and its hinge change direction.
      leftFinRoot: partPort([0, scaled(0.75, mantleLength), 0], "support"),
      rightFinRoot: partPort([0, scaled(0.75, mantleLength), 0], "support", [0, 0, 1, 0]),
    },
    form: {
      control: "contraction",
      follows: { solid: true, ports: true, mass: "kept" },
      rows: [
        { at: 0 },
        { at: 1, shape: mantleShape(closedR), ports: { margin: [closedR, 0, 0] } },
      ],
    },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });

  const headPorts: Record<string, ReturnType<typeof partPort>> = {
    front: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftTentacleRoot: partPort([scaled(0.45, headR), 0, scaled(-1, headR)], "support", PART_FRAMES.Y_TO_POS_X),
    rightTentacleRoot: partPort([scaled(-0.45, headR), 0, scaled(-1, headR)], "support", PART_FRAMES.Y_TO_POS_X),
  };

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

  const makeLimb = (len: PartMeasure, radius: PartMeasure, share: PartMeasure): IAutoMoviePartLeaf =>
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

  const limb = (name: string, length: PartMeasure, radius: PartMeasure, share: PartMeasure): IMountedPart => ({
    part: makeLimb(length, radius, share), at: A.ref("head", name + "Root"),
    demand: { mount: "root" }, joint: { type: "hinge", range: "endless" },
  });
  const branches: Record<string, IMountedPart> = {
    mantle: {
      part: mantle, at: A.ref("root", "mantleAxis"),
      demand: { mount: "opening" }, joinName: "mantleMount",
    },
    head: {
      part: head, at: A.ref("root", "headMount"),
      demand: { mount: "front" }, joinName: "headMount",
    },
    leftFin: {
      part: makeFin(), at: A.ref("mantle", "leftFinRoot"),
      demand: { mount: "root" }, joint: { type: "hinge", range: [negBeat, finBeat] },
    },
    rightFin: {
      part: makeFin(), at: A.ref("mantle", "rightFinRoot"),
      demand: { mount: "root" }, joint: { type: "hinge", range: [negBeat, finBeat] },
    },
    leftTentacle: limb("leftTentacle", tentacleLength, scaled(0.12, mantleDiameter), 0.04),
    rightTentacle: limb("rightTentacle", tentacleLength, scaled(0.12, mantleDiameter), 0.04),
  };

  const ports: Record<string, IAutoMoviePartRef> = {
    base: A.ref("root", "base"),
    margin: A.ref("mantle", "margin"),
    leftFinTip: A.ref("leftFin", "tip"),
    rightFinTip: A.ref("rightFin", "tip"),
    leftTentacleTip: A.ref("leftTentacle", "tip"),
    rightTentacleTip: A.ref("rightTentacle", "tip"),
  };
  const pairs: [string, string][] = [
    ["leftFin", "rightFin"],
    ["leftTentacle", "rightTentacle"],
  ];
  const growth = Chain.growth({ base: "root", body: root }, branches);
  const key = "arm{arm}";
  const count = { dimension: "{arm.count}" };
  const bearing = M.less(90, scaled(360, M.over({ dimension: "{arm.previous}" }, count)));
  const [x, , y] = bearingPoint(bearing, scaled(0.5, headR), 0);
  return A.assemble({
    ...growth,
    ports,
    controls: { contraction: A.ref("mantle", "contraction"), ...growth.controls },
    totalKg: massKg,
    groups: [{
      count: {
        name: "arms", value: input.arms ?? 8, least: 0, most: MOST_COPIES,
        reason: "The tentacles remain without arms.",
      },
      index: "arm",
      first: 1,
      each: {
        childPorts: {
          head: {
            [key + "Root"]: partPort([x, y, scaled(-1, headR)], "support", PART_FRAMES.Y_TO_POS_X),
          },
        },
        uses: {
          [key]: A.use(
            makeLimb(armLength, scaled(0.14, mantleDiameter), M.over(0.16, count)),
            { slot: { demand: { mount: "root" } } },
          ),
        },
        joins: { [key]: A.hinge(A.ref("head", key + "Root"), A.ref(key, "root"), "endless") },
        controls: { [key]: { joint: key } },
        ports: { [key + "Tip"]: A.ref(key, "tip") },
      },
      // Starting at +X, a half turn must span a whole number of arms for an X mirror.
      evenCount: { rig: { symmetries: [declareMirrorSymmetry(pairs)] } },
      whenReflected: {
        symmetries: { mirror: { parts: [{ from: key, to: "arm{arm.reflected}" }] } },
      },
    }],
  });
}
