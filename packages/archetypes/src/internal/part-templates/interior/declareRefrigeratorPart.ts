import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRefrigerator as Refrigerator } from "../../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { builtCount } from "../../authored-measures/builtCount";
import { hungDoor } from "../furniture/hungDoor";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middled } from "../mechanism/middled";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

type Dimension = Exclude<Refrigerator.Dimension, "mass">;

/**
 * Declare a fridge over a freezer with its back at `Z = 0`, whose two doors hang on the `+X`
 * side, each with its own handle.
 */
export function declareRefrigeratorPart(
  params: Refrigerator.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, mass, drawings, ...stated } = params;
  const build: Refrigerator.IBuild = { ...Refrigerator.BUILD, ...own };
  const { freezer, swing, wall, door, glass, handle } = build;
  const shelves: number = builtCount(build.shelves, 0);
  const size = sized<Dimension>(middled<Refrigerator.Dimension>(Refrigerator.BANDS), stated);
  const { height, width, depth, pullHeight } = size;
  const x: PartMeasure = times(0.5, width);
  const inner: PartMeasure = minus(width, 2 * wall);
  const face: PartMeasure = minus(depth, handle.reach);
  const carcass: PartMeasure = minus(face, door);
  const clear: PartMeasure = minus(carcass, wall);
  // The freezer takes its share of the height between the floor, the divider and the roof.
  const inside: PartMeasure = minus(height, 3 * wall);
  const sill: PartMeasure = plus(wall, times(freezer, inside));
  const divider: PartMeasure = plus(sill, wall);

  const boards: Record<string, IPartSolid> = {};
  const sites: Record<string, IPartContact> = {};
  for (let shelf = 1; shelf <= shelves; ++shelf) {
    const top: PartMeasure = plus(
      divider,
      times((shelf / (shelves + 1)) * (1 - freezer), inside),
    );
    boards[`shelf${shelf}`] = blockSolid(
      "glass",
      [times(-0.5, inner), minus(top, glass), wall],
      [times(0.5, inner), top, carcass],
      heft(3.5),
    );
    sites[`shelf${shelf}`] = padContact(
      [inner, clear],
      [0, top, plus(wall, times(0.5, clear))],
      facing("+y"),
    );
  }
  const leaf = (
    grip: string,
    low: PartMeasure,
    high: PartMeasure,
    pull: PartMeasure,
    kg: number,
  ): IPartMember =>
    hungDoor({
      sign: 1,
      edge: x,
      width,
      low,
      high,
      face,
      leaf: door,
      material: "steel",
      swing,
      kg,
      pull: {
        name: grip,
        height: pull,
        inset: handle.radius,
        length: handle.length,
        diameter: 2 * handle.radius,
        clearance: handle.reach - 2 * handle.radius,
        material: "aluminium",
      },
    });
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          ...caseSolids(
            "steel",
            [times(-1, x), 0, 0],
            [x, height, carcass],
            wall,
            ["left", "right", "back", "bottom", "roof"],
            heft(6),
          ),
          divider: blockSolid(
            "polystyrene",
            [times(-0.5, inner), sill, wall],
            [times(0.5, inner), divider, carcass],
            heft(2),
          ),
          ...boards,
        },
        sites,
      },
      fridgeDoor: leaf("fridgeGrip", divider, height, pullHeight, 10),
      // The bar ends where the leaf does.
      freezerDoor: leaf("freezerGrip", 0, divider, minus(divider, 0.5 * handle.length), 5),
    },
    totalKg: mass ?? middling(Refrigerator.BANDS.mass!),
    drawings,
    counts: {
      shelves: { count: build.shelves, least: 0, reason: "A fridge can stand on its divider alone." },
    },
  });
}
