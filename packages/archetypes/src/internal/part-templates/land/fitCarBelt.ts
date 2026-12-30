import type { ICarBuild } from "../../road-vehicle-geometry/ICarBuild";
import { SEATBELT_TONGUE_REFERENCE } from "../../seatbelt-tongue/SEATBELT_TONGUE_REFERENCE";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { product } from "../mechanism/product";
import { times } from "../mechanism/times";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";

/**
 * The fixed hardware of one belt and its release slide. The tongue is a separate part,
 * and staging runs the webbing through it from the anchor to the guide.
 */
export function fitCarBelt(
  solids: Record<string, IPartSolid>,
  sites: Record<string, IPartContact>,
  members: Record<string, IPartMember>,
  held: ICarBuild["belt"],
  colors: Readonly<Record<"trim" | "metal" | "buckleButtons", string>>,
  seat: {
    readonly name: string;
    readonly side: 1 | -1;
    readonly floor: PartPoint;
    readonly stalk: PartPoint;
    readonly buckle: PartPoint;
  },
): void {
  const { reel, lower, guide, buckle, button, fit } = held;
  const name = `${seat.name}Seatbelt`;
  const [x, y, z] = seat.floor;
  const [bx, by, bz] = seat.buckle;
  const inward = facing(seat.side === 1 ? "-x" : "+x", "+y");
  const trim = { ...BY_VOLUME, color: colors.trim };
  const guideY = plus(y, held.guideHeight);
  const lowerZ = plus(z, times(0.5, plus(reel[2], lower[2])));
  solids[name + "Reel"] = boxSolid("abs", reel, [x, plus(y, times(0.5, reel[1])), z], trim);
  solids[name + "Lower"] = boxSolid("steel", lower, [x, plus(y, times(0.5, lower[1])), lowerZ], {
    ...BY_VOLUME, color: colors.metal,
  });
  solids[name + "Guide"] = boxSolid("abs", guide, [x, guideY, z], trim);
  sites[name + "LowerAnchor"] = pointContact([x, plus(y, lower[1]), lowerZ], inward);
  sites[name + "Anchor"] = pointContact([minus(x, product(product(seat.side, 0.5), guide[0])), guideY, z], inward);
  sites[name + "Tongue"] = pointContact([x, minus(guideY, held.rest), z], inward);

  const slot = (center: number, width: PartMeasure, depth: PartMeasure) => [
    { x: minus(center, times(0.5, width)), y: times(-0.5, depth) },
    { x: plus(center, times(0.5, width)), y: times(-0.5, depth) },
    { x: plus(center, times(0.5, width)), y: times(0.5, depth) },
    { x: minus(center, times(0.5, width)), y: times(0.5, depth) },
  ];
  const tongue = SEATBELT_TONGUE_REFERENCE;
  const top = plus(by, buckle.height);
  solids[name + "Stalk"] = barSolid("steel", [held.stalk, 0], seat.stalk, seat.buckle, trim);
  solids[name + "Housing"] = {
    ...trim,
    material: "abs",
    shape: {
      type: "extrusion",
      outer: slot(0, buckle.width, buckle.depth),
      holes: [
        slot(0, plus(tongue.thickness, times(2, fit)), plus(tongue.bladeWidth, times(2, fit))),
        slot(button.x, plus(button.width, times(2, fit)), plus(button.depth, times(2, fit))),
      ],
      depth: buckle.height,
    },
    at: [bx, plus(by, times(0.5, buckle.height)), bz],
    turn: facing("-z"),
  };
  sites[name + "Buckle"] = pointContact([bx, top, bz], facing("+y"));
  const release = name + "Release";
  const press: PartPoint = [plus(bx, button.x), plus(top, button.press), bz];
  members[release] = {
    joint: { type: "slide", at: press, turn: facing("-y"), range: [0, button.press], home: 0 },
    solids: {
      button: boxSolid(
        "abs",
        [button.width, button.height, button.depth],
        [press[0], minus(press[1], times(0.5, button.height)), bz],
        { ...BY_VOLUME, color: colors.buckleButtons },
      ),
    },
    sites: { [release]: padContact([button.width, button.depth], press, facing("+y")) },
  };
}
