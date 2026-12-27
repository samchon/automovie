import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanCrownReach } from "./humanCrownReach";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { sketchHumanTooth } from "./sketchHumanTooth";

/**
 * Mesh the crowns of a mouth, one for each kind of tooth and share of its height that wear has left.
 *
 * Incisors and canines share a grid on the loft. Its rows are curves through
 * the neck and the root, with knots set by the chords of each tooth. Scaling
 * by width at a given height would move those rows off the curved surface.
 * The compound biting surfaces keep the cuts of the reference tooth.
 *
 * Derived: a stretched mesh has cells longer by the greatest stretch, so the cells are those that each tooth of the kind
 * allows, divided by its stretch.
 *
 * @param teeth The complete arch including the dimensions at empty sockets.
 *   A kind is meshed only when one of its teeth is requested.
 * @param accuracy Greatest distance between the mesh and the crown, millimetres.
 * @returns The mesh of one of these teeth at its place, in millimetres.
 */
export function meshHumanCrowns(
  teeth: readonly IAutoMovieHumanToothPlacement[], accuracy: number,
): (tooth: IAutoMovieHumanToothPlacement) => Mesh {
  const kinds: Map<string, IAutoMovieHumanToothPlacement[]> = new Map();
  for (const tooth of teeth) {
    const kind: string = kindOf(tooth.crown);
    const group: IAutoMovieHumanToothPlacement[] | undefined = kinds.get(kind);
    if (group) group.push(tooth);
    else kinds.set(kind, [tooth]);
  }
  const meshes: Map<string, AutoMovieGeometryLoftAssembly.IMesh> = new Map();
  return (tooth) => {
    const kind: string = kindOf(tooth.crown);
    const alike: readonly IAutoMovieHumanToothPlacement[] = kinds.get(kind) ??
      [tooth];
    const model: Crown = alike[0]!.crown;
    let mesh: AutoMovieGeometryLoftAssembly.IMesh | undefined = meshes.get(
      kind,
    );
    if (!mesh) {
      // A cell grows with the root of the accuracy and of the radius (`humanMouthCell`).
      const finest: number = Math.min(...alike.map(({ crown }) => {
        const stretch: number = Math.max(crown.width / model.width, crown.depth / model.depth, crown.height / model.height);
        return Math.min(crown.width, crown.depth) / (Math.min(model.width, model.depth) * stretch * stretch);
      }));
      mesh = AutoMovieGeometryLoftAssembly.mesh(sketchHumanTooth(
        { ...alike[0]!, neck: [0, 0, 0], axis: [0, 1, 0], along: [1, 0, 0], out: [0, 0, 1] }, accuracy * finest));
      meshes.set(kind, mesh);
    }

    const { crown } = tooth;
    if (crown.kind === "incisor" || crown.kind === "canine") {
      const node: AutoMovieGeometryLoftAssembly.INode = sketchHumanTooth(
        tooth,
        accuracy,
      );
      if (node.type !== "part")
        throw new Error("A cut crown has no single chart.");
      return {
        positions: AutoMovieGeometryLoftAssembly.sample(
          node.sketch,
          mesh.charts,
        ),
        indices: mesh.indices,
      };
    }
    const { at }: IHumanToothCrownSections = humanToothCrownSections(tooth);
    const root: number = rootOf(crown) / rootOf(model);
    const positions: Float64Array = new Float64Array(mesh.positions.length);
    for (let i: number = 0; i < mesh.positions.length; i += 3) {
      const [side, above, front]: AutoMovieVector3Tuple = [
        mesh.positions[i]!,
        mesh.positions[i + 1]!,
        mesh.positions[i + 2]!,
      ];
      const share: number = above / model.height;
      positions.set(
        at(above < 0 ? above * root : share * crown.height, [
          side * widthAt(crown, share) / widthAt(model, share),
          front * crown.depth / model.depth,
        ]),
        i,
      );
    }
    return { positions, indices: mesh.indices };
  };
}
type Crown = IAutoMovieHumanToothPlacement["crown"];

type Mesh = Pick<AutoMovieGeometryLoftAssembly.IMesh, "positions" | "indices">;

/** What two crowns have to share to be one body. */
function kindOf(crown: Crown): string {
  return JSON.stringify([crown.kind, humanCrownReach(crown) / crown.height]);
}

/** Depth to which a tooth goes on under its neck. */
function rootOf({ recession = 0 }: Crown): number {
  return recession + HUMAN_MOUTH_PRIOR_GINGIVA / 2;
}

/** Width of a crown at a share of its height, from the neck to the contacts and on. */
function widthAt({ kind, neck, width }: Crown, share: number): number {
  const { contact } = HUMAN_MOUTH_PRIOR_CROWN[kind];
  return share < contact
    ? neck + (width - neck) * Math.max(0, share) / contact
    : width;
}
