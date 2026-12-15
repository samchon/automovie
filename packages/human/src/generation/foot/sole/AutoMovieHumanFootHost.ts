import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootHost,
  IAutoMovieHumanFootPart,
} from "@automovie/interface";

import { humanFootHostAcrossSupport } from "../../../internal/foot/foot-host/humanFootHostAcrossSupport";
import { humanFootHostCreate } from "../../../internal/foot/foot-host/humanFootHostCreate";
import { humanFootHostPlace } from "../../../internal/foot/foot-host/humanFootHostPlace";
import { humanFootHostSourcePlan } from "../../../internal/foot/foot-host/humanFootHostSourcePlan";

/**
 * Pure local foot input, floor placement and original station/support plans.
 * These retained aggregate laws precede control preparation, breadth closure
 * and explicit part publication. Both unit and final transverse families
 * consume this same plan without constructing a parent part or loft.
 */
export namespace AutoMovieHumanFootHost {
  /**
   * Construct the same source family at one across scale; public breadth
   * belongs to the group, not this bare host.
   */
  export function create(
    name: "left" | "right",
    d: IAutoMovieHumanFootFrame.IDimensions,
    frame: IAutoMovieHumanFootHost.IFrame,
    plan: IAutoMovieHumanFootHost.IPlan,
    support: IAutoMovieHumanFootHost.ITransverse,
    transverse: number,
  ): IAutoMovieHumanFootPart.IInput {
    return humanFootHostCreate(name, d, frame, plan, support, transverse);
  }

  /**
   * The foot's frame: the axis turned out by its yaw, the heel behind the ankle
   * centre by the ankle's place along the foot (`AutoMovieHumanFootPlaces`).
   *
   * @param name The side.
   * @param d The foot's dimensions, calibration mm.
   * @param ankle The ankle centre.
   * @param scale Calibration millimetres per world millimetre.
   * @returns The frame.
   */
  export function place(
    name: "left" | "right",
    d: IAutoMovieHumanFootFrame.IDimensions,
    ankle: AutoMovieVector3Tuple,
    scale: number,
  ): IAutoMovieHumanFootHost.IFrame {
    return humanFootHostPlace(name, d, ankle, scale);
  }

  /**
   * Brannock horizontal breadth is the distance between across support planes
   * at the metatarsal heads, not one cut or their oblique chord (ANSUR II
   * handbook pp.83/84/112/113). The first head's public length and the retained
   * cascade convention bound the head region. The complete retained host uses
   * the same named knots and two-pole parameter as the foot builder. These
   * independent, dimensionless host supports transfer head-u before the
   * complete group's one common scale is solved. They are not themselves the
   * target public breadth. No section or skin is read.
   */
  export function acrossSupport(
    d: IAutoMovieHumanFootFrame.IDimensions,
    plan: IAutoMovieHumanFootHost.IPlan,
  ): IAutoMovieHumanFootHost.ITransverse {
    return humanFootHostAcrossSupport(d, plan);
  }

  /**
   * Preserve every anatomical/table station once, so inserting the public ball
   * or instep cannot make normalization use a different source spline.
   */
  export function sourcePlan(
    d: IAutoMovieHumanFootFrame.IDimensions,
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
    back: number,
  ): IAutoMovieHumanFootHost.IPlan {
    return humanFootHostSourcePlan(d, measures, scale, back);
  }
}
