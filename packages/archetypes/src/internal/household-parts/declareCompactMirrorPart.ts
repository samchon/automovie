import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { COMPACT_MIRROR_COLORS } from "../compact-mirror/COMPACT_MIRROR_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { clamshellPieces } from "./clamshellPieces";

type Measure = IObjectPart.Measure;

/** A shut compact on its base, or a hand mirror on its back with its handle toward `+Z`. */
export function declareCompactMirrorPart(
  params: AutoMovieArchetypeCompactMirror.IPartParams,
  reference: typeof AutoMovieArchetypeCompactMirror.REFERENCE,
  builds: typeof AutoMovieArchetypeCompactMirror.BUILDS,
): IAutoMoviePartAssembly {
  return params.kind === "handMirror"
    ? handMirror(params, reference.handMirror, builds.handMirror)
    : compact(params, reference.clamshellCompact, builds.clamshellCompact);
}

function compact(
  params: AutoMovieArchetypeCompactMirror.ICompactPartParams,
  reference: (typeof AutoMovieArchetypeCompactMirror.REFERENCE)["clamshellCompact"],
  build: AutoMovieArchetypeCompactMirror.IClamshellBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { pieces, hinge, sites } = clamshellPieces(
    size,
    { ...build, ...params.build },
    "lidHinge",
    { ...COMPACT_MIRROR_COLORS.clamshellCompact, ...params.colors },
  );
  return declareObjectPart({
    kg,
    pieces,
    moves: { lidHinge: hinge },
    sites: { baseGrip: sites.grip, face: sites.face, lidTab: sites.tab },
  });
}

/** A round frame with a back and a glass in it, and a handle of oval section. */
function handMirror(
  params: AutoMovieArchetypeCompactMirror.IHandMirrorPartParams,
  reference: (typeof AutoMovieArchetypeCompactMirror.REFERENCE)["handMirror"],
  stock: AutoMovieArchetypeCompactMirror.IHandMirrorBuild,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const colors = { ...COMPACT_MIRROR_COLORS.handMirror, ...params.colors };
  const wood = { matter: "wood", color: colors.frame } as const;
  const { thickness, frameWidth, handleLength, handleWidth, handleThickness } = size;
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const inner: Measure = difference<string>(radius, frameWidth);
  const bevel: Measure = scaled<string>(build.bevel, thickness);
  const cut: Measure = difference<string>(radius, bevel);
  const back: Measure = scaled<string>(build.back, thickness);
  const glass: Measure = scaled<string>(build.glass, thickness);
  const axis: Measure = scaled<string>(0.5, handleThickness);
  const half: Measure = scaled<string>(0.5, handleWidth);
  // The handle starts in the middle of the frame and ends in a dome.
  const root: Measure = difference<string>(radius, scaled<string>(0.5, frameWidth));
  const tip: Measure = difference<string>(sum<string>(radius, handleLength), axis);
  return declareObjectPart({
    kg,
    pieces: dressPieces({
      frame: turnedPiece(
        [
          { y: 0, radius: cut, bore: inner },
          { y: bevel, radius, bore: inner },
          { y: difference<string>(thickness, bevel), radius, bore: inner },
          { y: thickness, radius: cut, bore: inner },
        ],
        wood,
      ),
      back: rodPiece(inner, back, { ...wood, at: [0, scaled<string>(0.5, back), 0] }),
      glass: rodPiece(inner, glass, {
        matter: "glass",
        color: colors.glass,
        roughness: 0,
        at: [0, sum<string>(back, scaled<string>(0.5, glass)), 0],
      }),
      handle: {
        ...wood,
        at: [0, axis, 0],
        shape: {
          type: "oval",
          across: half,
          along: axis,
          from: { part: null, offset: { z: root } },
          to: { part: null, offset: { z: tip } },
          end: axis,
        },
      },
    }, PROP_DETAILS.mirror),
    sites: {
      grip: bodyGrip(
        [0, axis, sum<string>(radius, scaled<string>(0.5, handleLength))],
        "z+y",
        handleLength,
        axis,
        { matter: "wood" },
      ),
      face: {
        at: [0, sum<string>(back, glass), 0],
        surface: { type: "round", radius: inner },
        matter: "glass",
      },
    },
  });
}
