/** Public operations for Auto Movie Engine Render Node. */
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


  /** Name of the viewer object drawing one fluid domain's free surface. */
  export function autoMovieFluidSurfaceNodeName(domain: string): string {
    return `fluid:${domain}`;
  }

  /**
   * Name of the viewer group drawing the members of one population, which is also
   * its semantic mask id.
   */
  export function autoMoviePopulationNodeName(population: string): string {
    return `population:${population}`;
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
