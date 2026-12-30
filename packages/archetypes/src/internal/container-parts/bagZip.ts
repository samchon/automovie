import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { rodPiece } from "../object-parts/rodPiece";
import type { IBagPartBuild } from "./IBagPartBuild";

type Measure = IObjectPart.Measure;

/**
 * A zip along `+X` with its sliding pull, on the part of the bag that stands still.
 *
 * It runs over the top behind the seam of a bag that opens at its front, along the upper edge
 * of the front wall under a top lid, and over a pocket on the front of an open bag.
 */
export function bagZip(
  opening: AutoMovieArchetypeBag.IForm["opening"],
  { size, build, matter }: IBagPartBuild,
  { pullLength }: AutoMovieArchetypeBag.IZip,
): Required<Pick<IObjectPart, "pieces" | "moves" | "sites">> {
  const { zip, pocket, wall } = build;
  const face: Measure = scaled<string>(0.5, size.depth);
  const over: boolean = opening === "front";
  // The tape lies on the upper edge of a pocket that is as deep as the tape is thick.
  const pocketTop: Measure = scaled<string>(pocket.top, size.height);
  const y: Measure = over
    ? size.height
    : opening === "open"
      ? sum<string>(pocketTop, zip.radius)
      : difference<string>(size.height, sum<never>(wall, zip.radius));
  const z: Measure = over
    ? difference<string>(scaled<string>(difference<never>(build.seam, 0.5), size.depth), zip.radius)
    : opening === "open"
      ? sum<string>(face, zip.radius)
      : face;
  const length: Measure = scaled<string>(
    opening === "open" ? pocket.width : zip.reach,
    size.width,
  );
  const start: Measure = scaled<string>(-0.5, length);
  // The tab lies toward the front on a top, and hangs down a front.
  const lay = over ? "x+y" : "x+z";
  const pull: IObjectPart.Point = over
    ? [start, sum<string>(y, scaled<never>(2, zip.radius)), sum<string>(z, scaled<never>(0.5, pullLength))]
    : [start, difference<string>(y, scaled<never>(0.5, pullLength)), sum<string>(z, scaled<never>(2, zip.radius))];
  const tall: Measure = scaled<string>(pocket.height, size.height);
  return {
    pieces: {
      ...(opening === "open"
        ? {
            pocket: boxPiece([length, tall, scaled<never>(2, zip.radius)], {
              matter,
              at: [0, difference<string>(pocketTop, scaled<string>(0.5, tall)), z],
            }),
          }
        : {}),
      zipTape: rodPiece(zip.radius, length, {
        matter: "plastic",
        turn: BAR_LAYS[lay].rod,
        at: [0, y, z],
      }),
      zipTab: boxPiece(
        over
          ? [scaled<never>(2, zip.radius), scaled<never>(2, zip.radius), pullLength]
          : [scaled<never>(2, zip.radius), pullLength, scaled<never>(2, zip.radius)],
        { matter: "steel", on: "zipSlide", at: pull },
      ),
    },
    moves: {
      zipSlide: {
        type: "slide",
        at: [start, y, z],
        turn: BAR_LAYS[lay].rod,
        range: [0, length],
      },
    },
    sites: {
      zipTrack: bodyGrip([0, y, z], lay, length, zip.radius, { matter: "plastic" }),
      zipPull: {
        on: "zipSlide",
        at: pull,
        // Along the tab to its free end.
        turn: over ? BAR_LAYS["z+y"].site : OBJECT_TURNS.DOWN_FACING_POS_Z,
        surface: { type: "rectangle", width: pullLength, depth: scaled<never>(2, zip.radius) },
        matter: "steel",
      },
    },
  };
}
