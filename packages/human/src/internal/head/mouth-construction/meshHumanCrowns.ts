import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanCrownReach } from "./humanCrownReach";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { meshClosedLoftSketch } from "./meshClosedLoftSketch";
import { sketchHumanTooth } from "./sketchHumanTooth";

/**
 * Mesh the crowns of a mouth directly from their closed crown sketches, one
 * shared topology per kind of tooth and share of its height that wear has left.
 *
 * Incisors and canines evaluate their own loft vertices directly on the shared
 * closed-loft grid. Premolars and molars share the same closed-loft grid with
 * an analytical occlusal fossa (and buccal-lingual groove on molars) indented
 * on the biting cap so the fossa reads cleanly without octree CSG.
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
  const meshes: Map<string, Mesh> = new Map();
  return (tooth) => {
    const kind: string = kindOf(tooth.crown);
    const alike: readonly IAutoMovieHumanToothPlacement[] = kinds.get(kind) ??
      [tooth];
    const model: Crown = alike[0]!.crown;
    let mesh: Mesh | undefined = meshes.get(kind);
    if (!mesh) {
      const refTooth: IAutoMovieHumanToothPlacement = {
        ...alike[0]!,
        neck: [0, 0, 0],
        axis: [0, 1, 0],
        along: [1, 0, 0],
        out: [0, 0, 1],
      };
      const node: AutoMovieGeometryLoftAssembly.INode = sketchHumanTooth(
        refTooth,
        accuracy,
      );
      const bodySketch: AutoMovieGeometryLoftAssembly.ISketch =
        node.type === "part"
          ? node.sketch
          : (node.children[0] as Extract<AutoMovieGeometryLoftAssembly.INode, { type: "part" }>).sketch;
      const isBack: boolean = model.kind === "premolar" || model.kind === "molar";
      const reach: number = humanCrownReach(model);
      mesh = meshClosedLoftSketch(bodySketch, isBack
        ? {
            endCapRing: 0.55,
            transform: (point, ring, totalRings): AutoMovieVector3Tuple => {
              if (ring < totalRings - 1) return point;
              const [side, above, front] = point;
              const uFossa: number = side / (0.4 * model.width);
              const vFossa: number = front / (0.22 * model.depth);
              const r2Fossa: number = uFossa * uFossa + vFossa * vFossa;
              let floor: number = above;
              if (r2Fossa < 1) {
                const dip: number = 1 - r2Fossa;
                const fossaY: number = reach * (1 - 0.15 * dip);
                if (fossaY < floor) floor = fossaY;
              }
              if (model.kind === "molar") {
                const uGroove: number = front / (0.45 * model.depth);
                const vGroove: number = side / (0.09 * model.width);
                const r2Groove: number = uGroove * uGroove + vGroove * vGroove;
                if (r2Groove < 1) {
                  const dip: number = 1 - r2Groove;
                  const grooveY: number = reach * (1 - 0.2 * dip);
                  if (grooveY < floor) floor = grooveY;
                }
              }
              return [side, floor, front];
            },
          }
        : undefined);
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
      const built = meshClosedLoftSketch(node.sketch);
      return {
        positions: built.positions,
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
