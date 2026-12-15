import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanLimbFrame } from "../../internal/kinematics/limb-frame/humanLimbFrame";
import { humanLimbFrameCarry } from "../../internal/kinematics/limb-frame/humanLimbFrameCarry";
import { humanLimbFrameControls } from "../../internal/kinematics/limb-frame/humanLimbFrameControls";
import { humanLimbFrameLayer } from "../../internal/kinematics/limb-frame/humanLimbFrameLayer";
import { humanLimbFrameLayers } from "../../internal/kinematics/limb-frame/humanLimbFrameLayers";
import { humanLimbFrameMirror } from "../../internal/kinematics/limb-frame/humanLimbFrameMirror";
import { humanLimbFrameNormal } from "../../internal/kinematics/limb-frame/humanLimbFrameNormal";

/**
 * Section frames of a limb lofted on its bones, and the layers they carry.
 *
 * A limb's section at a station lies in a plane across its bone, the plane's
 * normal pointing up the chain toward its parent. The in-plane axes are carried
 * from one plane to the next by the least rotation that takes the one normal
 * to the other, the discrete rotation-minimising (parallel-transport) frame, so
 * they never flip and turn about the normal only as much as the bones' bend
 * forces. Across a joint the normal turns smoothly from one bone to the next,
 * and the frame turns with it; posed, a section is its frame moved by the bone
 * that carries it.
 *
 * A layer is a ring of world points expressed in its frame: the in-plane
 * coordinates are the section's spline controls, the out-of-plane residue its
 * lift, and the frame's own station derivative is given so the chain moves the
 * plane by the Hermite rule between layers, matching the field it was cut
 * from.
 */
export namespace AutoMovieHumanLimbFrame {
  /**
   * The in-plane axis carried from a plane of normal `from` to one of normal
   * `to`: the least rotation between the normals, about their cross product.
   */
  export function carry(
    u: AutoMovieVector3Tuple,
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanLimbFrameCarry(u, from, to);
  }

  /**
   * A frame from an origin, a normal toward increasing station and an
   * in-plane axis, completed so that the normal is `v x u`.
   */
  export function frame(
    origin: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    u: AutoMovieVector3Tuple,
  ): IAutoMovieLoftSectionFrame {
    return humanLimbFrame(origin, normal, u);
  }

  /** The frame's normal `v x u`, toward increasing station. */
  export function normal(f: IAutoMovieLoftSectionFrame): AutoMovieVector3Tuple {
    return humanLimbFrameNormal(f);
  }

  /**
   * The mirror image of a left-side frame across the midline (z to -z), with
   * `v` turned over so its normal still points up the chain.
   */
  export function mirror(
    f: IAutoMovieLoftSectionFrame,
  ): IAutoMovieLoftSectionFrame {
    return humanLimbFrameMirror(f);
  }

  /** Spline controls and lift of a ring in its frame. */
  export function controls(
    sample: IAutoMovieHumanLimbFrame.ISample,
    order: number,
  ): IAutoMovieHumanLimbFrame.IControlsResult {
    return humanLimbFrameControls(sample, order);
  }

  /**
   * A principal layer from its section and the sections a small station step
   * either side: values from the section, every slope (coefficients, lift and
   * the plane's components) the central difference of the neighbours, each
   * read in its own frame.
   */
  export function layer(
    here: IAutoMovieHumanLimbFrame.ISample,
    before: IAutoMovieHumanLimbFrame.ISample,
    after: IAutoMovieHumanLimbFrame.ISample,
    order: number,
  ): IAutoMovieLoftChain.ILayer {
    return humanLimbFrameLayer(here, before, after, order);
  }

  /**
   * Layers from sections already sampled at their stations, the slopes the
   * three-point derivative over the neighbouring layers (one-sided at the
   * ends), for a chain whose sections exist only at its layers.
   */
  export function layers(
    samples: readonly IAutoMovieHumanLimbFrame.ISample[],
    order: number,
  ): IAutoMovieLoftChain.ILayer[] {
    return humanLimbFrameLayers(samples, order);
  }
}
