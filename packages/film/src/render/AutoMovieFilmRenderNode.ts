import type {
  IAutoMovieCompiledEffect,
  IAutoMovieFlameCue,
  IAutoMovieRenderDrawable,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";

import { populationNodeName } from "../internal/semantic-mask/populationNodeName";

/** Names of what a film draws outside the nodes of its scene, and what the semantic mask reads of it. */
export namespace AutoMovieFilmRenderNode {
  /**
   * Name of the viewer mesh drawing one flame cue, which also serves as its
   * semantic mask ID: `flame:<node>/<cue id>`.
   */
  export function autoMovieFlameNodeName(node: string, cue: string): string {
    return `flame:${node}/${cue}`;
  }

  /** Name of the viewer mesh drawing the particles of one effect. */
  export function autoMovieEffectNodeName(
    zone: string,
    effect: string,
  ): string {
    return `effect:${zone}:${effect}`;
  }

  /** One flame as a drawable that belongs to the thing that burns. */
  export function flame(
    { id, node }: Pick<IAutoMovieFlameCue, "id" | "node">,
  ): IAutoMovieRenderDrawable {
    const name: string = autoMovieFlameNodeName(node, id);
    return {
      id: name,
      kind: "flame",
      label: null,
      owner: `node:${node}`,
      nodes: [name],
    };
  }

  /**
   * The picture on one face as a drawable that belongs to the thing with the face. It is
   * the whole face, whatever its layers hold.
   */
  export function surfaceGraphic(
    { node, surface }: Pick<IAutoMovieSurfaceGraphicTrack, "node" | "surface">,
  ): IAutoMovieRenderDrawable {
    const name: string = autoMovieSurfaceGraphicNodeName(node, surface);
    return {
      id: name,
      kind: "surface-graphic",
      label: null,
      owner: `node:${node}`,
      nodes: [name],
    };
  }

  /**
   * The particles of one effect as a drawable. In a mask its mesh draws only the particles
   * that hide most of what is behind them.
   */
  export function effect(
    { id, zone, kind }: Pick<IAutoMovieCompiledEffect, "id" | "zone" | "kind">,
  ): IAutoMovieRenderDrawable {
    return {
      id: `effect:${id}`,
      kind: "effect",
      label: kind,
      owner: null,
      nodes: [autoMovieEffectNodeName(zone, id)],
    };
  }

  /** Name of the viewer object drawing one fluid domain's free surface. */
  export function autoMovieFluidSurfaceNodeName(domain: string): string {
    return `fluid:${domain}`;
  }

  /**
   * Name of the viewer group drawing the members of one population, which is also
   * its semantic mask id.
   */
  export function autoMoviePopulationNodeName(population: string): string {
    return populationNodeName(population);
  }

  /**
   * Name of the viewer object drawing one surface graphic track, which is also
   * its semantic mask id: `surface-graphic:<node>/<surface>`.
   *
   * Mirrors the surface graphics builder in `render`. The engine cannot import
   * the viewer and the mask has to be derivable without a renderer, so the name
   * both sides agree on lives here.
   */
  export function autoMovieSurfaceGraphicNodeName(
    node: string,
    surface: string,
  ): string {
    return `surface-graphic:${node}/${surface}`;
  }
}
