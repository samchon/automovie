import type {
  IAutoMovieConstruction,
  IAutoMovieConstructionCurvatureWidth,
  IAutoMovieConstructionNode,
  IAutoMovieHumanHeadComposer,
  IAutoMovieHumanHeadFeatures,
} from "@automovie/interface";

import { humanSeamUnionWidth } from "../../seam/seam-union/humanSeamUnionWidth";
import { readHumanQuinticShare } from "../../shape-curves/readHumanQuinticShare";
import { HUMAN_HEAD_INNER_PARTS_INSET } from "../head-inner-parts/HUMAN_HEAD_INNER_PARTS_INSET";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { HUMAN_MOUTH_PITCH } from "../mouth/HUMAN_MOUTH_PITCH";
import { HUMAN_HEAD_TREE_COUNT } from "./HUMAN_HEAD_TREE_COUNT";
import { HUMAN_HEAD_TREE_END } from "./HUMAN_HEAD_TREE_END";
import { HUMAN_HEAD_TREE_GRAZING } from "./HUMAN_HEAD_TREE_GRAZING";
import { HUMAN_HEAD_TREE_METRES } from "./HUMAN_HEAD_TREE_METRES";
import { HUMAN_HEAD_TREE_ROWS } from "./HUMAN_HEAD_TREE_ROWS";
import { HUMAN_HEAD_TREE_SHARE } from "./HUMAN_HEAD_TREE_SHARE";
import { HUMAN_HEAD_TREE_TOLERANCE } from "./HUMAN_HEAD_TREE_TOLERANCE";

/**
 * The head's tree.
 *
 * @param composed The composer's output.
 * @returns The tree.
 */
export function humanHeadTreeOf(
  composed: Pick<IAutoMovieHumanHeadComposer.IOutput, "massView" | "parts">,
): IAutoMovieConstruction {
  // The wing crosses the dorsal wall, its root fillet and the cheek.
  // Trace children on that assembled atlas. Joining them to the isolated
  // nose first leaves their cuts crossing the later root trim.
  const children = new Map<string, IAutoMovieHumanHeadComposer.IPlaced[]>();
  for (const placed of composed.parts) {
    const parent = placed.feature.parent;
    const group = children.get(parent);
    if (group === undefined) children.set(parent, [placed]);
    else group.push(placed);
  }
  let root: IAutoMovieConstructionNode = composed.massView;
  function attach(parent: string): void {
    const group = children.get(parent);
    if (group === undefined) return;
    children.delete(parent);
    for (const placed of group) {
      root = join(placed, root, placed.view);
      attach(placed.feature.part.name);
    }
  }
  attach("head.mass");
  return { name: "head", root };
}

/**
 * A join node of a part onto its host.
 */
function join(
  placed: IAutoMovieHumanHeadComposer.IPlaced,
  host: IAutoMovieConstructionNode,
  part: IAutoMovieConstructionNode,
): IAutoMovieConstructionNode {
  const feature: IAutoMovieHumanHeadFeatures.IFeature = placed.feature;
  if (typeof feature.join === "object")
    return {
      ...feature.join,
      name: "port." + feature.part.name,
      band: "band." + feature.part.name,
      host,
      hostFace: feature.parent,
      part,
      partFace: feature.part.name,
      partEnd: "bottom",
      correspondence: "length",
      ribbons: "common",
    };
  // At the midline each section centre bisects the chord from stomion to
  // labrale. Its outer end gives a regular seed away from the oral slit.
  const upper: boolean = feature.part.name === "lip.upper";
  const lip: boolean = upper || feature.part.name === "lip.lower";
  // A lip has one half-aperture for its inner fillet. For the nasal tip
  // only the part of the cap above the ridge is available to the blend.
  const height: number = lip
    ? HUMAN_MOUTH_PITCH
    : feature.part.name === "nose.lobule"
      ? Math.min(
          feature.size.height,
          feature.part.stations.at(-1)! - feature.contact,
        )
      : feature.size.height;
  // A dome crosses its parent between its base and its apex; a long one
  // is searched across its middle, where its wall stands steepest.
  const search: IJoinSearch =
    feature.search ?? {
      phase: feature.elongated === true ? Math.PI / 2 : 0,
      from: 0,
      to: 1,
    };
  // Adjacent cuts share the host skin. Bound the host fillets by the
  // overlap reserved at the root, independently of the exposed section.
  const wing: boolean = feature.part.name.startsWith("nose.ala.");
  const nostril: boolean = feature.part.name.startsWith("nose.nostril.");
  const groove: boolean = feature.part.name === "sulcus.mentolabial" ||
    feature.part.name === "philtrum";
  const halfExtent: number = feature.part.name.startsWith("nose.") || groove
    ? Math.min(feature.size.halfExtent, HUMAN_HEAD_INNER_PARTS_INSET)
    : feature.size.halfExtent;
  const width: IAutoMovieConstructionCurvatureWidth = {
    type: "curvature",
    share: HUMAN_HEAD_TREE_SHARE,
    cap: humanSeamUnionWidth(height, halfExtent) * HUMAN_HEAD_TREE_METRES,
    end: HUMAN_HEAD_TREE_END,
  };
  const nose: boolean = feature.part.name === "nose";
  const count: number = nose
    ? 2 * HUMAN_HEAD_TREE_COUNT
    : HUMAN_HEAD_TREE_COUNT;
  const hostWidth: IAutoMovieConstructionCurvatureWidth =
    lip || groove || wing || nostril ? { ...width } : width;
  if (nostril) {
    // The nostril opening shares the narrow alar underside with the wing's
    // own root fillet; reserve half the host-side inset so the rail stays
    // strictly inside nose.ala without consuming the entire face strip.
    hostWidth.cap /= 2;
  }
  if (wing || groove) {
    // Turn over the exposed flank to the centre of the section while
    // preserving the narrow host strip alongside the next opening.
    width.cap = humanSeamUnionWidth(
      wing ? 2 * HUMAN_HEAD_INNER_PARTS_INSET : feature.size.halfExtent,
      feature.size.halfExtent,
    ) * HUMAN_HEAD_TREE_METRES;
  }
  if (wing && !feature.elongated) {
    // The upper alar arc is clear of the nostril. Give it the span of
    // the wing itself and retain the reserved widths under the opening.
    const outer: number = feature.size.halfExtent / 2 * HUMAN_HEAD_TREE_METRES;
    // The cheek and the dorsal fillet share the host-side overlap.
    // Reserve half for each where the wing crosses between charts.
    hostWidth.cap /= 2;
    for (const rail of [width, hostWidth]) {
      const span = rail === hostWidth ? outer / 2 : outer;
      rail.clock = "phase";
      rail.caps = Array.from({ length: count }, (_, i): number =>
        rail.cap + (span - rail.cap) * readHumanQuinticShare(Math.cos(2 * Math.PI * i / count)),
      );
    }
  }
  if (lip) {
    // The aperture bounds only the wet margin. On the opposite half
    // the available material runs from the border to the crest, half a
    // vermilion chord. Resolve both spans in the lip's section plane.
    // Keep the skin between the oral seam and the two grooves intact.
    const outer: number = humanSeamUnionWidth(feature.size.height, halfExtent) *
      HUMAN_HEAD_TREE_METRES;
    width.clock = "phase";
    width.caps = Array.from({ length: count }, (_, i): number => {
      const facing: number = (upper ? 1 : -1) * Math.cos(2 * Math.PI * i / count);
      return width.cap + (outer - width.cap) * readHumanQuinticShare(facing);
    });
    hostWidth.clock = "phase";
    hostWidth.caps = width.caps.map((cap) =>
      Math.min(cap, HUMAN_HEAD_INNER_PARTS_INSET * HUMAN_HEAD_TREE_METRES / 2),
    );
  }
  if (nose && feature.elongated === true) {
    // The trace starts under the tip and reaches the root halfway round.
    // Interpolate the two section widths over the full arc on each side.
    // Holding the tip width to the midpoint of each side pushes the dorsal
    // host rail into the medial eye opening on narrow nasal bridges.
    const face = HUMAN_HEAD_PRIOR_PRIOR.face;
    const share: number = face.dorsum[face.profileKnots.indexOf(1)]!;
    const root: number = humanSeamUnionWidth(height, halfExtent * share) *
      HUMAN_HEAD_TREE_METRES;
    width.caps = Array.from({ length: count }, (_, i): number => {
      const halfArc: number = count / 2;
      const distance: number = Math.abs(i - halfArc);
      return width.cap + (root - width.cap) * readHumanQuinticShare(1 - distance / halfArc);
    });
  }
  return {
    type: "join",
    kind: feature.join,
    name: `blend.${feature.part.name}`,
    host,
    part,
    seed: lip ? {
      type: "point",
      partFace: feature.part.name,
      hostFace: feature.parent,
      part: { station: 0, phase: upper ? 0 : Math.PI },
      host: {
        station: (2 * feature.part.axis.at(0).origin[1] - feature.seed[1]) * HUMAN_HEAD_TREE_METRES,
        phase: 0,
      },
    } : {
      type: "search",
      partFace: feature.part.name,
      hostFace: feature.material?.name ?? feature.parent,
      phase: search.phase,
      ...(feature.elongated && !feature.search ? { phases: 4 } : {}),
      from: search.from,
      to: search.to,
    },
    parameter:
      feature.elongated === true ? { type: "arc" } : { type: "phase" },
    partWidth: width,
    // The lateral wing spans an internal G2 seam. There the distance
    // to a chart end vanishes even though the host continues. Keep the
    // physical curvature and clearance limits across the entire atlas.
    hostWidth: wing
      ? { ...hostWidth, end: null }
      : hostWidth,
    continuity: "G2",
    // Resolve the root seam also at each half-step: the wing traces
    // across its chords, whose sag falls quadratically with the step.
    count,
    rows: HUMAN_HEAD_TREE_ROWS,
    tolerance: HUMAN_HEAD_TREE_TOLERANCE * HUMAN_HEAD_TREE_METRES,
    grazing: HUMAN_HEAD_TREE_GRAZING,
  };
}

interface IJoinSearch {
  phase: number;
  from: number;
  to: number;
}
