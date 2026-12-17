import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeFields,
} from "@automovie/interface";

import { HUMAN_F1_ARM_END_MM } from "../arm/f1-arm-end/HUMAN_F1_ARM_END_MM";
import { HUMAN_F1_NATIVE_CALIBRATION_ARM } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_ARM";
import { HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES";
import { HUMAN_F1_NATIVE_CALIBRATION_LEG } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_LEG";
import { HUMAN_F1_NATIVE_CALIBRATION_RAIL } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_RAIL";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import { humanF1SegmentLengthsAxes } from "../calibration/f1-segment-lengths/humanF1SegmentLengthsAxes";
import { AutoMovieHumanF1Centres } from "../native-body/f1/AutoMovieHumanF1Centres";
import { AutoMovieHumanF1Placement } from "../native-body/f1/AutoMovieHumanF1Placement";
import { HUMAN_F1_ROOT_RAILS_ARM } from "../shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_ARM";
import { humanF1TrunkLengthMap } from "../trunk/f1-trunk-length/humanF1TrunkLengthMap";
import { humanF1TrunkLengthPreimage } from "../trunk/f1-trunk-length/humanF1TrunkLengthPreimage";
import type { IHumanNativeShapeProvider } from "./IHumanNativeShapeProvider";
import { prepareHumanNativeRest } from "./prepareHumanNativeRest";

/** Provisional calibration and placement for the experimental reference body. */
export const HUMAN_F1_NATIVE_SHAPE_PROVIDER: IHumanNativeShapeProvider = {
  calibration: {
    wall: HUMAN_F1_NATIVE_CALIBRATION_WALL,
    arm: HUMAN_F1_NATIVE_CALIBRATION_ARM,
    armEndMm: HUMAN_F1_ARM_END_MM,
    armRootRails: HUMAN_F1_ROOT_RAILS_ARM,
    leg: HUMAN_F1_NATIVE_CALIBRATION_LEG,
    legRootRailMm: HUMAN_F1_NATIVE_CALIBRATION_RAIL.leg,
    extremities: HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES,
    get footAxes(): readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
      return humanF1SegmentLengthsAxes().foot;
    },
  },
  extractSkeleton: prepareHumanNativeRest,
  reposeFamily(
    prior: IAutoMovieHumanConicLoft.IFamily,
    rest: ReturnType<IHumanNativeShapeProvider["extractSkeleton"]>,
    fields: IAutoMovieHumanNativeFields,
  ): IAutoMovieHumanConicLoft.IFamily {
    return AutoMovieHumanF1Placement.repose(
      prior,
      rest.frames,
      rest.local ?? ((name: string): AutoMovieVector3Tuple =>
        AutoMovieHumanF1Centres.local(name, fields.lengths, rest.chain)),
    ).family;
  },
  trunkMap: humanF1TrunkLengthMap,
  trunkPreimage: humanF1TrunkLengthPreimage,
};
