import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeBarrel } from "../../../../../templates/furniture/AutoMovieArchetypeBarrel";
import { catalogueSizing } from "../../authored-measures/catalogueSizing";
import { BARREL_BANDS } from "../../furniture-geometry/BARREL_BANDS";
import { BARREL_DRUMS } from "../../furniture-geometry/BARREL_DRUMS";
import { FIXTURE_DRESSES } from "../../fixture-detail/FIXTURE_DRESSES";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { passedOn } from "../mechanism/passedOn";
import { plus } from "../mechanism/plus";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

/** Declare an upright drum or keg closed by two heads, with what stands in it. */
export function declareBarrelPart(params: AutoMovieArchetypeBarrel.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "steelDrum", model, mass, contents, drawings, ...stated } = params;
  const stock = {
    diameter: middling(BARREL_BANDS[kind].diameter!),
    wall: AutoMovieArchetypeBarrel.WALLS[kind],
  };
  const drum = kind === "steelDrum" ? catalogueSizing(
    "steelDrum", model ?? "DWG20459",
    { diameter: "m", height: "m", wall: "m", mass: "kg" },
    BARREL_DRUMS.steelDrum, { ...stated, mass }, stock,
  ) : undefined;
  const tare: PartMeasure = drum?.size.mass ?? mass ?? AutoMovieArchetypeBarrel.REFERENCE.keg.mass;
  const size = drum?.size ?? sized<"diameter" | "height" | "wall">(
    { ...stock, height: middling(BARREL_BANDS.keg.height!) }, stated,
  );
  const { height, wall } = size;
  const radius: PartMeasure = times(0.5, size.diameter);
  const inner: PartMeasure = minus(radius, wall);
  const head = (at: PartMeasure): IPartSolid =>
    tubeSolid("steel", [inner, 0], wall, [0, at, 0], heft(1));
  const grip = (sign: 1 | -1) =>
    edgeContact(
      radius,
      [times(sign, radius), height, 0],
      facing(sign === 1 ? "+x" : "-x", "+z"),
    );
  const barrel = declareMechanismPart({
    members: {
      body: {
        solids: {
          wall: {
            ...tubeSolid("steel", [radius, inner], height, [0, 0, 0], heft(6)),
            drawing: kind === "keg" ? FIXTURE_DRESSES.keg : FIXTURE_DRESSES.steelDrum,
          },
          lowerHead: head(0),
          upperHead: head(minus(height, wall)),
          ...(contents === undefined
            ? {}
            : {
                contents: tubeSolid(
                  contents.material ?? "polyethylene",
                  [inner, 0],
                  contents.depth ?? minus(height, times(2, wall)),
                  [0, wall, 0],
                  { weight: { type: "measured", kg: contents.mass } },
                ),
              }),
        },
        sites: {
          leftGrip: grip(1),
          rightGrip: grip(-1),
          top: roundContact(radius, [0, height, 0], facing("+y")),
        },
      },
    },
    pairs: [["leftGrip", "rightGrip"]],
    totalKg: contents === undefined ? tare : plus(tare, contents.mass),
    drawings,
  });
  return drum === undefined ? barrel : passedOn(barrel, drum.sizing);
}
