import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Joints of the woman of `F1_PARAMETERS` in the posture of her skin, in
 * millimetres: left, up and forward.
 *
 * @todo Give her the lengths of her bones as parameters, so that the law of the
 * skeleton places these joints like any other person's.
 */
export const HUMAN_DRAWN_JOINTS: Readonly<Record<string, AutoMovieVector3Tuple>> = {
  hips: [0, 917.75, 25.5],
  spine: [0, 1068.08, 43.86],
  chest: [0, 1278.85, 9.86],
  neck: [0, 1429.27, -13.79],
  atlas: [0, 1536.2, 8.65],
  leftEye: [31.05, 1591, 93.76],
  rightEye: [-31.05, 1591, 93.76],
  leftUpperArm: [142.77, 1349.19, -17.04],
  leftLowerArm: [303.6, 1138.47, -9.89],
  leftHand: [426.61, 991.08, 140.75],
  leftUpperLeg: [96.55, 901.29, 26.08],
  leftLowerLeg: [116.91, 466.16, 17.09],
  leftFoot: [134.28, 72.65, 1.93],
  leftThumbMetacarpal: [418.34, 982.5, 172.06],
  leftThumbProximal: [416.2, 966.57, 213.09],
  leftThumbDistal: [416.87, 949.5, 232.89],
  leftIndexProximal: [455.43, 953.09, 208.46],
  leftIndexIntermediate: [463.15, 922.36, 234.8],
  leftIndexDistal: [463.3, 904.47, 247.13],
  leftMiddleProximal: [468.04, 945.68, 191.53],
  leftMiddleIntermediate: [477.87, 911.66, 217.09],
  leftMiddleDistal: [475.14, 888.31, 230.6],
  leftRingProximal: [465.92, 937.6, 173.03],
  leftRingIntermediate: [476.66, 906.01, 189.68],
  leftRingDistal: [472.78, 879.71, 200.7],
  leftLittleProximal: [460.38, 926.57, 158.6],
  leftLittleIntermediate: [466.4, 902.16, 167.18],
  leftLittleDistal: [464.54, 887.46, 172.05],
  leftHalluxProximal: [131.66, 19.25, 148.07],
  leftHalluxDistal: [139.63, 15.42, 175.6],
  leftToe2Proximal: [155.26, 20.92, 141.33],
  leftToe2Intermediate: [163.8, 14.98, 168.61],
  leftToe3Proximal: [171.91, 19.5, 138.43],
  leftToe3Intermediate: [179.16, 12.93, 159.78],
  leftToe4Proximal: [184.72, 18.35, 129.32],
  leftToe4Intermediate: [192.1, 13.38, 148.55],
  leftToe5Proximal: [197.23, 14.69, 117.77],
  leftToe5Intermediate: [201.04, 11.99, 132.51],
};
