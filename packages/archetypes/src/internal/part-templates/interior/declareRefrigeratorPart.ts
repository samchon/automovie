import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRefrigerator } from "../../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { hungDoor } from "../furniture/hungDoor";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { memberGroup } from "../mechanism/memberGroup";
import { middled } from "../mechanism/middled";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";

type Dimension = Exclude<AutoMovieArchetypeRefrigerator.Dimension, "mass">;

/**
 * Declare a fridge over a freezer with its back at `Z = 0`, whose two doors hang on the `+X`
 * side, each with its own handle.
 */
export function declareRefrigeratorPart(
  params: AutoMovieArchetypeRefrigerator.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, mass, drawings, ...stated } = params;
  const build: AutoMovieArchetypeRefrigerator.IBuild = { ...AutoMovieArchetypeRefrigerator.BUILD, ...own };
  const { freezer, swing, wall, door, glass, handle } = build;
  const size = sized<Dimension>(middled<AutoMovieArchetypeRefrigerator.Dimension>(AutoMovieArchetypeRefrigerator.BANDS), stated);
  const { height, width, depth, pullHeight } = size;
  const x: PartMeasure = times(0.5, width);
  const inner: PartMeasure = minus(width, times(2, wall));
  const face: PartMeasure = minus(depth, handle.reach);
  const carcass: PartMeasure = minus(face, door);
  const clear: PartMeasure = minus(carcass, wall);
  // The freezer takes its share of the height between the floor, the divider and the roof.
  const inside: PartMeasure = minus(height, times(3, wall));
  const sill: PartMeasure = plus(wall, times(freezer, inside));
  const divider: PartMeasure = plus(sill, wall);

  const top = plus(divider, times({
    operator: "/", left: { dimension: "{shelf}" }, right: plus(build.shelves, 1),
  }, times(minus(1, freezer), inside)));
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
        diameter: times(2, handle.radius),
        clearance: minus(handle.reach, times(2, handle.radius)),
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
        },
      },
      fridgeDoor: leaf("fridgeGrip", divider, height, pullHeight, 10),
      // The bar ends where the leaf does.
      freezerDoor: leaf("freezerGrip", 0, divider, minus(divider, times(0.5, handle.length)), 5),
    },
    totalKg: mass ?? middling(AutoMovieArchetypeRefrigerator.BANDS.mass!),
    drawings,
    groups: [{
      count: { name: "shelves", value: build.shelves, least: 0, reason: "A fridge can stand on its divider alone." },
      index: "shelf",
      first: 1,
      each: memberGroup({
        members: {
          body: {
            solids: {
              "shelf{shelf}": blockSolid("glass",
                [times(-0.5, inner), minus(top, glass), wall],
                [times(0.5, inner), top, carcass], heft(3.5)),
            },
            sites: {
              "shelf{shelf}": padContact([inner, clear],
                [0, top, plus(wall, times(0.5, clear))], facing("+y")),
            },
          },
        },
      }),
    }],
  });
}
