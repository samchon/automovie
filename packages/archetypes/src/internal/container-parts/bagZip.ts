import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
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
  // The front of the pocket lies its hollow and its cloth before the wall.
  const front: Measure = opening === "open" ? sum<string>(face, POCKET) : face;
  const y: Measure = over
    ? size.height
    : opening === "open"
      ? scaled<string>(pocket.top, size.height)
      : difference<string>(size.height, wall + zip.radius);
  const z: Measure = over
    ? difference<string>(scaled<string>(build.seam - 0.5, size.depth), zip.radius)
    : front;
  const length: Measure = scaled<string>(
    opening === "open" ? pocket.width * zip.reach : zip.reach,
    size.width,
  );
  const start: Measure = scaled<string>(-0.5, length);
  // The tab lies toward the front on a top, and hangs down a front.
  const lay = over ? "x+y" : "x+z";
  const pull: IObjectPart.Point = over
    ? [start, sum<string>(y, 2 * zip.radius), sum<string>(z, 0.5 * pullLength)]
    : [start, difference<string>(y, 0.5 * pullLength), sum<string>(z, 2 * zip.radius)];
  const tall: Measure = scaled<string>(pocket.height, size.height);
  return {
    pieces: {
      ...(opening === "open"
        ? {
            pocket: boxPiece([scaled<string>(pocket.width, size.width), tall, POCKET], {
              matter,
              at: [
                0,
                difference<string>(y, scaled<string>(0.5, tall)),
                sum<string>(face, 0.5 * POCKET),
              ],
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
          ? [2 * zip.radius, 2 * zip.radius, pullLength]
          : [2 * zip.radius, pullLength, 2 * zip.radius],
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
        turn: BAR_LAYS[lay].site,
        surface: { type: "rectangle", width: 2 * zip.radius, depth: pullLength },
        matter: "steel",
      },
    },
  };
}

/** Depth of a flat pocket on a tote's front, metres, an estimate. */
const POCKET = 0.008;
