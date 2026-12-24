import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionSplit,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionViews } from "../../geometry/construction/AutoMovieGeometryConstructionViews";
import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";
import type { IAutoMovieConstructionState } from "../../geometry/construction/IAutoMovieConstructionState";
import { AutoMovieGeometryLoftFrame } from "../../geometry/loft/AutoMovieGeometryLoftFrame";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import { AutoMovieGeometrySolidBody } from "../../geometry/solid/AutoMovieGeometrySolidBody";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryConstructionSplitOperations from "../../operations/AutoMovieGeometryConstructionSplitOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IConstructionSplitRealizeFace } from "./IConstructionSplitRealizeFace";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const CONSTRUCTION_VIEWS_SCALE = AutoMovieGeometryConstructionViews.SCALE;
const basisConstructionSplitCompose = AutoMovieGeometryConstructionSplitOperations.basisConstructionSplitCompose;

/*
 * Walk every child and admit its face: realized after the checkpoint and not
 * already cut on the side that faces the host. Returns the faces in the
 * children's order, or the refusal.
 */
export function constructionSplitRealizeAdmit(
  node: IAutoMovieConstructionSplit,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  snapshot: IAutoMovieConstructionState.ISnapshot,
  walk: (node: IAutoMovieConstructionNode) => void,
): IAutoMovieResult<IConstructionSplitRealizeFace[], IAutoMovieGeometryError, null> {
  for (const child of node.children) walk(child.part);
  const out: IConstructionSplitRealizeFace[] = [];
  for (const child of node.children) {
    const index: number | undefined = state.faces.get(child.partFace);
    const chain: IAutoMovieLoftChain | undefined = state.chains.get(
      child.partFace,
    );
    if (index === undefined || index < snapshot.faces || chain === undefined)
      return refuseGeometry("construction", `the child face ${child.partFace} was not realized`);
    const kind: "start" | "end" = child.partEnd === "bottom" ? "start" : "end";
    if (AutoMovieGeometrySolidBody.ended(body, index, kind))
      return refuseGeometry("construction", `the child face ${child.partFace}'s ${child.partEnd} side is already cut away`);
    const surface: IAutoMovieSolidSurface = body.faces[index]!.surface;
    const into: 1 | -1 = child.partEnd === "bottom" ? 1 : -1;
    const domain: [number, number] = surface.domain ?? [
      chain.layers[0]!.y,
      chain.layers[chain.layers.length - 1]!.y,
    ];
    const layer: IAutoMovieLoftChain.ILayer =
      chain.layers[child.partEnd === "bottom" ? 0 : chain.layers.length - 1]!;
    const basis: IAutoMovieConstructionSplitCompose.IBasis | null =
      basisConstructionSplitCompose(
        layer.frame ?? AutoMovieGeometryLoftFrame.horizontal(layer.y),
        into,
      );
    out.push({
      index,
      chain,
      surface,
      into,
      kind,
      domain,
      read:
        basis === null
          ? null
          : {
              name: child.partFace,
              surface,
              into,
              stations: chain.layers
                .map((l: IAutoMovieLoftChain.ILayer): number => l.y)
                .filter(
                  (y: number): boolean => y >= domain[0] && y <= domain[1],
                ),
              rail: child.rail * CONSTRUCTION_VIEWS_SCALE,
              basis,
            },
    });
  }
  return { success: true, value: out };
}
