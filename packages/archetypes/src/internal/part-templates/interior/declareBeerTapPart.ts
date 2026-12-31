import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBeerTap } from "../../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Dimension = Exclude<AutoMovieArchetypeBeerTap.Dimension, "mass">;

const SIDES = [
  ["left", 0.5],
  ["right", -0.5],
] as const;

/** Declare a beer tower on its counter with two faucets toward `+Z`, each with its own lever. */
export function declareBeerTapPart(params: AutoMovieArchetypeBeerTap.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = AutoMovieArchetypeBeerTap.REFERENCE.mass, drawings, ...stated } = params;
  const size = sized<Dimension>(
    { ...middled<AutoMovieArchetypeBeerTap.Dimension>(AutoMovieArchetypeBeerTap.BANDS), ...AutoMovieArchetypeBeerTap.REFERENCE },
    stated,
  );
  const { height, plate, headDiameter, headWidth, faucetDrop, pull } = size;
  const bar: PartMeasure = times(0.5, size.bodyWidth);
  const head: PartMeasure = times(0.5, headDiameter);
  const middle: PartMeasure = minus(height, head);
  const out: PartMeasure = plus(head, size.faucetOut);
  const mouth: PartMeasure = minus(middle, faucetDrop);
  const solids: Record<string, IPartSolid> = {
    base: tubeSolid(
      "stainlessSteel",
      [times(0.5, size.baseDiameter), 0],
      plate,
      [0, 0, 0],
      heft(0.8),
    ),
    column: tubeSolid(
      "stainlessSteel",
      [times(0.5, size.columnDiameter), 0],
      minus(height, headDiameter, plate),
      [0, plate, 0],
      heft(1),
    ),
    head: tubeSolid(
      "stainlessSteel",
      [head, 0],
      headWidth,
      [times(-0.5, headWidth), middle, 0],
      { turn: facing("+x"), ...heft(1.6) },
    ),
  };
  const sites: Record<string, IPartContact> = {};
  const levers: Record<string, IPartMember> = {};
  for (const [side, share] of SIDES) {
    const x: PartMeasure = times(share, size.spacing);
    solids[`${side}Faucet`] = tubeSolid(
      "brass",
      [bar, 0],
      size.faucetLength,
      [x, middle, head],
      { turn: facing("+z"), ...heft(0.5) },
    );
    solids[`${side}Spout`] = tubeSolid(
      "brass",
      [bar, 0],
      minus(faucetDrop, bar),
      [x, mouth, out],
      heft(0.2),
    );
    sites[`${side}Mouth`] = pointContact([x, mouth, out], facing("-y"));
    levers[`${side}Pull`] = {
      // The top of the lever comes toward the person who pulls it.
      joint: { type: "hinge", at: [x, middle, out], turn: facing("+x"), range: [0, pull] },
      solids: {
        stud: tubeSolid(
          "brass",
          [times(0.5, size.studWidth), 0],
          minus(size.studRise, faucetDrop, bar),
          [x, plus(middle, bar), out],
          heft(0.05),
        ),
      },
      sites: {
        [`${side}Tap`]: pointContact([x, plus(mouth, size.studRise), out], facing("+z", "+y")),
      },
    };
  }
  return declareMechanismPart({
    members: { body: { solids, sites }, ...levers },
    pairs: [
      ["leftPull", "rightPull"],
      ["leftMouth", "rightMouth"],
      ["leftTap", "rightTap"],
    ],
    totalKg: mass,
    drawings,
  });
}
