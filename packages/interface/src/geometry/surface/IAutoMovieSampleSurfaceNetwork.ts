import type { IAutoMovieSurfaceNetwork } from "./IAutoMovieSurfaceNetwork";

/** Rest-only surface-network sampling through the shared network rig compiler. */
export namespace IAutoMovieSampleSurfaceNetwork {
  /**
   * Sample a surface network into a quad control cage at one tier.
   *
   * This is the rest cage of `rigSurfaceNetwork` without bindings,
   * which states every fill rule, the welding identity, the topology guarantee,
   * the limit fit and which vertices it holds, the UV default and every
   * refusal. A caller that poses the network every frame compiles the rig once
   * and calls its `pose` instead of sampling a posed network again.
   */
  export interface IProps {
    /**
     * Rest network in model metres. The sampler delegates admission and
     * topology construction to rigSurfaceNetwork and returns its newly
     * constructed cage.
     */
    network: IAutoMovieSurfaceNetwork;

    /**
     * Tier key selecting authored patch and edge sampling counts. Missing,
     * unsafe or nonpositive counts are rejected by network rig compilation.
     */
    tier: string;

    /**
     * Largest distance in metres that a face of the cage may keep from the
     * surface. Every authored count of the tier is then multiplied by the same
     * whole number, which keeps sides, bands and rings matched, until the
     * middles of its faces and edges are that near. Omitted, the authored counts
     * are used as they are. A ring held to stated positions has one for each of
     * its authored vertices and refuses more.
     *
     * @exclusiveMinimum 0
     */
    deviation?: number;

    /**
     * Omitted means true: inverse-fit free control positions to limit targets.
     * False keeps geometric samples as controls and reports zero residual; ring
     * pins and rest girth constraints still apply.
     */
    fit?: boolean;
  }
}
