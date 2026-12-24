import type { IAutoMovieRenderSubject } from "@automovie/interface";

import { AutoMovieFilmRenderNode } from "../../render/AutoMovieFilmRenderNode";
import type { IFrameDrawable } from "./IFrameDrawable";

/**
 * List all that a frame draws outside its scene nodes. Only this function knows
 * the lists by kind of a subject.
 */
export function listFrameDrawables(
  subject: IAutoMovieRenderSubject,
): IFrameDrawable[] {
  const list: IFrameDrawable[] = [];
  function add(
    id: string,
    kind: string,
    nodes: readonly string[],
    names: Partial<Pick<IFrameDrawable, "label" | "owner">> = {},
  ): void {
    list.push({ id, kind, label: null, owner: null, ...names, nodes });
  }

  for (const { id } of subject.populations ?? []) {
    const name: string = AutoMovieFilmRenderNode.autoMoviePopulationNodeName(id);
    add(name, "population", [name]);
  }
  // A surface graphic paints its whole face, whatever its layers hold.
  for (const { node, surface } of subject.surfaceGraphics ?? []) {
    const name: string = AutoMovieFilmRenderNode.autoMovieSurfaceGraphicNodeName(
      node,
      surface,
    );
    add(name, "surface-graphic", [name], { owner: `node:${node}` });
  }
  // The mesh of an effect draws in the mask only the particles that hide most
  // of what is behind them.
  for (const { id, zone, kind } of subject.effects ?? [])
    add(
      `effect:${id}`,
      "effect",
      [AutoMovieFilmRenderNode.autoMovieEffectNodeName(zone, id)],
      { label: kind },
    );
  // The free surface of a bound domain is named after the domain, not the body.
  for (const { id, domain, nodes, owner } of subject.waterBodies ?? [])
    add(
      `water-body:${id}`,
      "water-body",
      domain === null
        ? nodes
        : [
            ...nodes,
            AutoMovieFilmRenderNode.autoMovieFluidSurfaceNodeName(domain.id),
          ],
      { owner },
    );
  for (const { id, node } of subject.flames ?? []) {
    const name: string = AutoMovieFilmRenderNode.autoMovieFlameNodeName(node, id);
    add(name, "flame", [name], { owner: `node:${node}` });
  }
  for (const { id, kind, nodes, label, owner } of subject.drawables ?? [])
    add(id, kind, nodes, { label, owner });
  return list;
}
