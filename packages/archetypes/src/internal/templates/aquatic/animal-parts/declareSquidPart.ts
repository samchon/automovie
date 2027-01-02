import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
} from "@automovie/interface";

import type { AutoMovieArchetypeSquid } from "../../../../templates/animals/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeChain } from "../../../../templates/mechanisms/AutoMovieArchetypeChain";
import type { IAutoMovieArchetypeMounted } from "../../../../templates/mechanisms/IAutoMovieArchetypeMounted";
import { difference } from "../authored-measures/difference";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { bearingPoint } from "../part-templates/bearingPoint";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { SQUID_BUILD } from "../squid-geometry/SQUID_BUILD";
import { SQUID_COLORS } from "../squid-geometry/SQUID_COLORS";
import { AutoMovieArchetypeOutline } from "../../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { declareSquidBuildPart } from "./declareSquidBuildPart";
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
  if (input.build !== undefined) {
    return declareSquidBuildPart({ ...input, build: input.build });
  }
  const mantleLength = input.mantleLength ?? 0.3;
  const mantleDiameter = input.mantleDiameter ?? 0.08;
  const finSpan = input.finSpan ?? 0.14;
  const armLength = input.armLength ?? 0.18;
  const tentacleLength = input.tentacleLength ?? 0.32;
  const finBeat = input.finBeat ?? 35;
  const massKg = input.massKg ?? 0.45;
  const material: string = input.material ?? "skin";
  const colors = { ...SQUID_COLORS, ...input.colors };

  const mantleR = scaled(0.5, mantleDiameter);
  const headR = scaled(0.45, mantleDiameter);
  const finWidth = scaled(0.5, finSpan);
  const finRoot = input.finRoot;
  const finLen = finRoot === undefined
    ? scaled(0.35, mantleLength)
    : scaled(difference(1, finRoot), mantleLength);
  const finAtY = finRoot === undefined
    ? scaled(0.75, mantleLength)
    : scaled(scaled(0.5, sum(1, finRoot)), mantleLength);
  const finThick = scaled(0.08, mantleDiameter);
  const negBeat = scaled(-1, finBeat);

  const root = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    mantleAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
    headMount: partPort([0, 0, scaled(-0.5, headR)], "support", PART_FRAMES.IDENTITY),
  });

  const closedR = MEASURE.times(MEASURE.less(1, SQUID_BUILD.jet), mantleR);
  const mantleLeaf = (radius: PartMeasure): IAutoMoviePartLeaf => AutoMovieArchetypeTurned.vessel({
    stations: [
      { y: 0, radius },
      { y: scaled(0.5, mantleLength), radius },
      { y: mantleLength, radius: scaled(0.15, radius) },
    ],
    wall: scaled(0.2, scaled(0.15, radius)),
    floor: scaled(0.1, mantleLength),
    matter: {
      material,
      color: colors.body,
      weight: { type: "allocated", share: 0.5 },
    },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
  const mantleRest = mantleLeaf(mantleR);
  const mantle: IAutoMoviePartLeaf = {
    ...mantleRest,
    ports: {
      ...mantleRest.ports,
      opening: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      margin: partPort([mantleR, 0, 0], "support"),
      // The two half-spans meet along the mantle axis. Rotate the right fin about
      // the normal to its face so both its reach and its hinge change direction.
      leftFinRoot: partPort([0, finAtY, 0], "support"),
      rightFinRoot: partPort([0, finAtY, 0], "support", [0, 0, 1, 0]),
    },
    form: {
      control: "contraction",
      follows: { solid: true, ports: true, mass: "kept" },
      rows: [
        { at: 0 },
        { at: 1, shape: mantleLeaf(closedR).element.shape, ports: { margin: [closedR, 0, 0] } },
      ],
    },
  };

  const headCore = AutoMovieArchetypeTurned.ball({
    radius: headR,
    matter: {
      material,
      color: colors.body,
      weight: { type: "allocated", share: 0.16 },
    },
  });
  const headPorts: Record<string, ReturnType<typeof partPort>> = {
    ...headCore.ports,
    front: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftTentacleRoot: partPort([scaled(0.45, headR), 0, scaled(-1, headR)], "support", PART_FRAMES.Y_TO_POS_X),
    rightTentacleRoot: partPort([scaled(-0.45, headR), 0, scaled(-1, headR)], "support", PART_FRAMES.Y_TO_POS_X),
  };
  const head: IAutoMoviePartLeaf = { ...headCore, ports: headPorts };

  const finOutline = AutoMovieArchetypeOutline.rectangle({ width: finWidth, height: finLen });
  const makeFin = (): IAutoMoviePartLeaf => {
    const plate = AutoMovieArchetypePlate.part({
      outline: finOutline,
      thickness: finThick,
      matter: {
        material,
        color: colors.body,
        weight: { type: "allocated", share: 0.05 },
      },
      drawing: APPARATUS_DRESSES.sheetZ,
    });
    return {
      ...plate,
      ports: {
        ...plate.ports,
        root: partPort([scaled(-0.5, finWidth), 0, 0], "base"),
        tip: partPort([scaled(0.5, finWidth), 0, 0], "support"),
      },
    };
  };

  const makeLimb = (len: PartMeasure, radius: PartMeasure, share: PartMeasure): IAutoMoviePartLeaf => {
    const turned = AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius },
        { y: len, radius: scaled(0.4, radius) },
      ],
      matter: {
        material,
        color: colors.limbs,
        weight: { type: "allocated", share },
      },
    });
    return {
      ...turned,
      ports: {
        ...turned.ports,
        root: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X_ROLL),
        tip: partPort([0, len, 0], "support"),
      },
    };
  };

  const limb = (name: string, length: PartMeasure, radius: PartMeasure, share: PartMeasure): IAutoMovieArchetypeMounted => ({
    part: makeLimb(length, radius, share), at: AutoMovieArchetypePart.ref("head", name + "Root"),
    demand: { mount: "root" }, joint: { type: "hinge", range: "endless" },
  });
  const branches: Record<string, IAutoMovieArchetypeMounted> = {
    mantle: {
      part: mantle, at: AutoMovieArchetypePart.ref("root", "mantleAxis"),
      demand: { mount: "opening" }, joinName: "mantleMount",
    },
    head: {
      part: head, at: AutoMovieArchetypePart.ref("root", "headMount"),
      demand: { mount: "front" }, joinName: "headMount",
    },
    leftFin: {
      part: makeFin(), at: AutoMovieArchetypePart.ref("mantle", "leftFinRoot"),
      demand: { mount: "root" }, joint: { type: "hinge", range: [negBeat, finBeat] },
    },
    rightFin: {
      part: makeFin(), at: AutoMovieArchetypePart.ref("mantle", "rightFinRoot"),
      demand: { mount: "root" }, joint: { type: "hinge", range: [negBeat, finBeat] },
    },
    leftTentacle: limb("leftTentacle", tentacleLength, scaled(0.12, mantleDiameter), 0.04),
    rightTentacle: limb("rightTentacle", tentacleLength, scaled(0.12, mantleDiameter), 0.04),
  };

  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("root", "base"),
    margin: AutoMovieArchetypePart.ref("mantle", "margin"),
    leftFinTip: AutoMovieArchetypePart.ref("leftFin", "tip"),
    rightFinTip: AutoMovieArchetypePart.ref("rightFin", "tip"),
    leftTentacleTip: AutoMovieArchetypePart.ref("leftTentacle", "tip"),
    rightTentacleTip: AutoMovieArchetypePart.ref("rightTentacle", "tip"),
  };
  const pairs: [string, string][] = [
    ["leftFin", "rightFin"],
    ["leftTentacle", "rightTentacle"],
  ];
  const growth = AutoMovieArchetypeChain.growth({ base: "root", body: root }, branches);
  const key = "arm{arm}";
  const count = { dimension: "{arm.count}" };
  const bearing = MEASURE.less(90, scaled(360, MEASURE.over({ dimension: "{arm.previous}" }, count)));
  const [x, , y] = bearingPoint(bearing, scaled(0.5, headR), 0);
  return AutoMovieArchetypePart.assemble({
    ...growth,
    ports,
    controls: { contraction: AutoMovieArchetypePart.ref("mantle", "contraction"), ...growth.controls },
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
          [key]: AutoMovieArchetypePart.use(
            makeLimb(armLength, scaled(0.14, mantleDiameter), MEASURE.over(0.16, count)),
            { slot: { demand: { mount: "root" } } },
          ),
        },
        joins: { [key]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("head", key + "Root"), AutoMovieArchetypePart.ref(key, "root"), "endless") },
        controls: { [key]: { joint: key } },
        ports: { [key + "Tip"]: AutoMovieArchetypePart.ref(key, "tip") },
      },
      // Starting at +X, a half turn must span a whole number of arms for an X mirror.
      evenCount: { rig: { symmetries: [declareMirrorSymmetry(pairs)] } },
      whenReflected: {
        symmetries: { mirror: { parts: [{ from: key, to: "arm{arm.reflected}" }] } },
      },
    }],
  });
}
