import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeHobble } from "../../../../templates/animals/AutoMovieArchetypeHobble";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { HOBBLE_COLORS } from "../tack/HOBBLE_COLORS";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative fore-hobble assembly with left and right cannon cuffs and connecting strap.
 */
export function declareHobblePart(
  input: AutoMovieArchetypeHobble.IPartParams = {},
): IAutoMoviePartAssembly {
  const cannon = input.cannon ?? 0.03;
  const strap = input.strap ?? 0.35;
  const cuffWidth = input.cuffWidth ?? 0.05;
  const cuffThickness = input.cuffThickness ?? 0.006;
  const cordRadius = input.cordRadius ?? 0.006;
  const massKg = input.massKg ?? 0.45;
  const material: string = input.material ?? "leather";

  const outerR = sum(cannon, cuffThickness);
  const halfSpacing = scaled(0.5, strap);
  const halfStrap = difference(halfSpacing, outerR);

  const carrier = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftCuff: partPort([halfSpacing, 0, 0], "support", PART_FRAMES.IDENTITY),
    rightCuff: partPort([scaled(-1, halfSpacing), 0, 0], "support", PART_FRAMES.IDENTITY),
    strapAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
  });

  const makeCuff = (): IAutoMoviePartLeaf => {
    const turned = AutoMovieArchetypeTurned.solid({
      stations: [
        { y: scaled(-0.5, cuffWidth), radius: outerR, bore: cannon },
        { y: scaled(0.5, cuffWidth), radius: outerR, bore: cannon },
      ],
      matter: {
        material,
        color: HOBBLE_COLORS.cuff,
        weight: { type: "allocated", share: 0.4 },
      },
      drawing: input.drawing ?? dressOf(TACK_DRESSES.hobble, "leftCuff"),
    });
    return {
      ...turned,
      ports: {
        center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        cannon: partPort([0, 0, 0], "support", PART_FRAMES.IDENTITY, {
          spec: "equid-cannon",
          radius: cannon,
          clearance: [0, 0.008],
        }),
      },
      sites: {
        cuff: {
          frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY },
          holds: { turnY: { type: "open" } },
          surface: { type: "round", radius: cannon },
        },
      },
    };
  };

  const strapTurned = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: scaled(-1, halfStrap), radius: cordRadius },
      { y: halfStrap, radius: cordRadius },
    ],
    matter: {
      material: "rope",
      color: HOBBLE_COLORS.strap,
      weight: { type: "allocated", share: 0.2 },
    },
  });
  const strapLeaf: IAutoMoviePartLeaf = {
    ...strapTurned,
    ports: {
      center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    },
  };

  return AutoMovieArchetypePart.assemble({
    base: "carrier",
    uses: {
      carrier: AutoMovieArchetypePart.use(carrier),
      leftCuff: AutoMovieArchetypePart.use(makeCuff()),
      rightCuff: AutoMovieArchetypePart.use(makeCuff()),
      strap: AutoMovieArchetypePart.use(strapLeaf),
    },
    joins: {
      leftCuffMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("carrier", "leftCuff"), AutoMovieArchetypePart.ref("leftCuff", "center")),
      rightCuffMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("carrier", "rightCuff"), AutoMovieArchetypePart.ref("rightCuff", "center")),
      strapMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("carrier", "strapAxis"), AutoMovieArchetypePart.ref("strap", "center")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("carrier", "base"),
      leftCannon: AutoMovieArchetypePart.ref("leftCuff", "cannon"),
      rightCannon: AutoMovieArchetypePart.ref("rightCuff", "cannon"),
    },
    sites: {
      leftCuff: AutoMovieArchetypePart.ref("leftCuff", "cuff"),
      rightCuff: AutoMovieArchetypePart.ref("rightCuff", "cuff"),
    },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftCuff", "rightCuff"]])],
    },
  });
}
