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

  /** Name of the viewer group drawing the members of one formation. */
  export function autoMovieFormationNodeName(formation: string): string {
    return `formation:${formation}`;
  }

  /** Name of the viewer object drawing one fluid domain's free surface. */
  export function autoMovieFluidSurfaceNodeName(domain: string): string {
    return `water:${domain}`;
  }

  /**
   * Name of the viewer group drawing the members of one instance set, which is
   * also its semantic mask id.
   */
  export function autoMovieInstanceSetNodeName(instanceSet: string): string {
    return `instance-set:${instanceSet}`;
  }

  /**
   * Name of the viewer object drawing one soft-body panel.
   *
   * Mirrors `buildSoftBodyObject`. The engine cannot import the viewer and the
   * mask has to be derivable without a renderer, so the names both sides agree
   * on live here and are asserted by the test suite, exactly as the standable
   * ground's group name is.
   */
  export function autoMovieSoftBodyNodeName(domain: string): string {
    return `soft:${domain}`;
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
