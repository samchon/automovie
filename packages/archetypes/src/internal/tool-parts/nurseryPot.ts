import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { GARDEN_TOOL_DRESS } from "../garden-tools/GARDEN_TOOL_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { rodPiece } from "../object-parts/rodPiece";
import { vesselPiece } from "../object-parts/vesselPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/**
 * A pot that opens up to a band round its rim, one wall proud of the pot.
 *
 * @param rim Height of the band's foot, of the pot's.
 * @returns Its pieces, the hand's place `pot` round the wall below the band, and the room
 *   inside from its floor to the band's foot, metres.
 */
export function nurseryPot(
  size: Readonly<
    Record<Exclude<AutoMovieArchetypeGardenTool.NurseryPotDimension, "mass">, Measure>
  >,
  rim: number,
): Required<Pick<IObjectPart, "pieces" | "sites">> & {
  readonly room: Readonly<Record<"floor" | "top" | "bottomRadius" | "topRadius", Measure>>;
} {
  const { potHeight, potWall } = size;
  const foot: Measure = scaled<string>(0.5, size.potBottomDiameter);
  const outer: Measure = scaled<string>(0.5, size.potTopDiameter);
  const wall: Measure = difference<string>(outer, potWall);
  const band: Measure = scaled<string>(rim, potHeight);
  const bandHeight: Measure = scaled<string>(difference<string>(1, rim), potHeight);
  const matter = { matter: "plastic" } as const;
  return {
    pieces: dressPieces({
      pot: vesselPiece(
        [
          { y: 0, radius: foot },
          { y: band, radius: wall },
          { y: potHeight, radius: wall },
        ],
        potWall,
        potWall,
        matter,
      ),
      rim: rodPiece(outer, bandHeight, {
        ...matter,
        bore: wall,
        at: [0, sum<string>(band, scaled<string>(0.5, bandHeight)), 0],
      }),
    }, GARDEN_TOOL_DRESS),
    sites: {
      pot: bodyGrip(
        [0, scaled<string>(0.5, sum<string>(potWall, band)), 0],
        "y-x",
        difference<string>(band, potWall),
        scaled<string>(0.5, sum<string>(foot, wall)),
        matter,
      ),
    },
    room: {
      floor: potWall,
      top: band,
      bottomRadius: difference<string>(foot, potWall),
      topRadius: difference<string>(wall, potWall),
    },
  };
}
