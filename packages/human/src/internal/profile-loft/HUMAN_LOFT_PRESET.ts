import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { HUMAN_LOFT_ARM } from "./preset/HUMAN_LOFT_ARM";
import { HUMAN_LOFT_ARMPIT } from "./preset/HUMAN_LOFT_ARMPIT";
import { HUMAN_LOFT_BIGTOE } from "./preset/HUMAN_LOFT_BIGTOE";
import { HUMAN_LOFT_BIGTOE_NAIL } from "./preset/HUMAN_LOFT_BIGTOE_NAIL";
import { HUMAN_LOFT_EAR } from "./preset/HUMAN_LOFT_EAR";
import { HUMAN_LOFT_GLOBE } from "./preset/HUMAN_LOFT_GLOBE";
import { HUMAN_LOFT_HEAD } from "./preset/HUMAN_LOFT_HEAD";
import { HUMAN_LOFT_INDEX } from "./preset/HUMAN_LOFT_INDEX";
import { HUMAN_LOFT_INDEXTOE } from "./preset/HUMAN_LOFT_INDEXTOE";
import { HUMAN_LOFT_INDEXTOE_NAIL } from "./preset/HUMAN_LOFT_INDEXTOE_NAIL";
import { HUMAN_LOFT_INDEX_NAIL } from "./preset/HUMAN_LOFT_INDEX_NAIL";
import { HUMAN_LOFT_INDEX_WEB } from "./preset/HUMAN_LOFT_INDEX_WEB";
import { HUMAN_LOFT_LEG } from "./preset/HUMAN_LOFT_LEG";
import { HUMAN_LOFT_LIDS } from "./preset/HUMAN_LOFT_LIDS";
import { HUMAN_LOFT_LIPS } from "./preset/HUMAN_LOFT_LIPS";
import { HUMAN_LOFT_LIP_SLIT } from "./preset/HUMAN_LOFT_LIP_SLIT";
import { HUMAN_LOFT_LITTLETOE } from "./preset/HUMAN_LOFT_LITTLETOE";
import { HUMAN_LOFT_LITTLETOE_NAIL } from "./preset/HUMAN_LOFT_LITTLETOE_NAIL";
import { HUMAN_LOFT_MIDDLE } from "./preset/HUMAN_LOFT_MIDDLE";
import { HUMAN_LOFT_MIDDLETOE } from "./preset/HUMAN_LOFT_MIDDLETOE";
import { HUMAN_LOFT_MIDDLETOE_NAIL } from "./preset/HUMAN_LOFT_MIDDLETOE_NAIL";
import { HUMAN_LOFT_MIDDLE_NAIL } from "./preset/HUMAN_LOFT_MIDDLE_NAIL";
import { HUMAN_LOFT_MIDDLE_WEB } from "./preset/HUMAN_LOFT_MIDDLE_WEB";
import { HUMAN_LOFT_NOSTRIL } from "./preset/HUMAN_LOFT_NOSTRIL";
import { HUMAN_LOFT_PINKY } from "./preset/HUMAN_LOFT_PINKY";
import { HUMAN_LOFT_PINKY_NAIL } from "./preset/HUMAN_LOFT_PINKY_NAIL";
import { HUMAN_LOFT_RING } from "./preset/HUMAN_LOFT_RING";
import { HUMAN_LOFT_RINGTOE } from "./preset/HUMAN_LOFT_RINGTOE";
import { HUMAN_LOFT_RINGTOE_NAIL } from "./preset/HUMAN_LOFT_RINGTOE_NAIL";
import { HUMAN_LOFT_RING_NAIL } from "./preset/HUMAN_LOFT_RING_NAIL";
import { HUMAN_LOFT_RING_WEB } from "./preset/HUMAN_LOFT_RING_WEB";
import { HUMAN_LOFT_THUMB } from "./preset/HUMAN_LOFT_THUMB";
import { HUMAN_LOFT_THUMB_NAIL } from "./preset/HUMAN_LOFT_THUMB_NAIL";
import { HUMAN_LOFT_THUMB_WEB } from "./preset/HUMAN_LOFT_THUMB_WEB";
import { HUMAN_LOFT_TRUNK } from "./preset/HUMAN_LOFT_TRUNK";

/**
 * Sketches of one adult body in its rest posture. These coordinates are the
 * only source of the shape. They describe that single body and no population.
 * They stand on rig points, so another skeleton carries them along. Parts with
 * a reflection hold the left side only.
 */
export const HUMAN_LOFT_PRESET: IHumanLoftPreset = {
  joints: {
    hips: [0, 917.75, 25.5],
    spine: [0, 1068.08, 43.86],
    chest: [0, 1278.85, 9.86],
    neck: [0, 1429.27, -13.79],
    atlas: [0, 1481.76, -2.32],
    head: [0, 1536.2, 8.65],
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
  },
  landmarks: {
    vertex: [0, 1694.25, 15.1],
    opisthocranion: [0, 1596.29, -72.4],
    glabella: [0, 1613.48, 116.69],
    eurion: [80.49, 1621.96, 11.56],
    zygion: [70.64, 1559.53, 54.9],
    frontotemporale: [54.64, 1617.42, 91.54],
    superaurale: [87.77, 1596.74, 10.92],
    subaurale: [72.16, 1537.76, 22.81],
    postaurale: [92.05, 1577.75, -4.39],
    otobasionSuperius: [79.8, 1587.1, 21.8],
    helix: [91.54, 1563.46, 1.03],
    mastoid: [70.5, 1562, -1],
    nasion: [0, 1595, 115],
    pronasale: [0, 1553, 136],
    subnasale: [0, 1541, 125],
    alare: [18.7, 1548, 114.87],
    palpebraleSuperius: [31.05, 1595.32, 106.17],
    palpebraleInferius: [31.05, 1581.56, 103.38],
    labraleSuperius: [0, 1530.8, 121],
    stomion: [0, 1519, 109],
    labraleInferius: [0, 1506.9, 116.7],
    sublabiale: [0, 1500, 108],
    pogonion: [0, 1493, 109],
    menton: [0, 1479, 95],
    cervical: [0, 1475, 57],
    endocanthion: [16.3, 1584.9, 99],
    exocanthion: [47, 1589.6, 94],
    cheilion: [26.3, 1516.6, 97],
    tragion: [72.5, 1562, 24],
    gonion: [55.12, 1508, 12],
  },
  parts: {
    arm: HUMAN_LOFT_ARM,
    armpit: HUMAN_LOFT_ARMPIT,
    bigtoe: HUMAN_LOFT_BIGTOE,
    bigtoeNail: HUMAN_LOFT_BIGTOE_NAIL,
    ear: HUMAN_LOFT_EAR,
    globe: HUMAN_LOFT_GLOBE,
    head: HUMAN_LOFT_HEAD,
    index: HUMAN_LOFT_INDEX,
    indexNail: HUMAN_LOFT_INDEX_NAIL,
    indexWeb: HUMAN_LOFT_INDEX_WEB,
    indextoe: HUMAN_LOFT_INDEXTOE,
    indextoeNail: HUMAN_LOFT_INDEXTOE_NAIL,
    leg: HUMAN_LOFT_LEG,
    lids: HUMAN_LOFT_LIDS,
    lipSlit: HUMAN_LOFT_LIP_SLIT,
    lips: HUMAN_LOFT_LIPS,
    littletoe: HUMAN_LOFT_LITTLETOE,
    littletoeNail: HUMAN_LOFT_LITTLETOE_NAIL,
    middle: HUMAN_LOFT_MIDDLE,
    middleNail: HUMAN_LOFT_MIDDLE_NAIL,
    middleWeb: HUMAN_LOFT_MIDDLE_WEB,
    middletoe: HUMAN_LOFT_MIDDLETOE,
    middletoeNail: HUMAN_LOFT_MIDDLETOE_NAIL,
    nostril: HUMAN_LOFT_NOSTRIL,
    pinky: HUMAN_LOFT_PINKY,
    pinkyNail: HUMAN_LOFT_PINKY_NAIL,
    ring: HUMAN_LOFT_RING,
    ringNail: HUMAN_LOFT_RING_NAIL,
    ringWeb: HUMAN_LOFT_RING_WEB,
    ringtoe: HUMAN_LOFT_RINGTOE,
    ringtoeNail: HUMAN_LOFT_RINGTOE_NAIL,
    thumb: HUMAN_LOFT_THUMB,
    thumbNail: HUMAN_LOFT_THUMB_NAIL,
    thumbWeb: HUMAN_LOFT_THUMB_WEB,
    trunk: HUMAN_LOFT_TRUNK,
  },
  // Skins join within the finest cell of the coarser one. A narrower join lies
  // below what the mesh can show and breaks into specks.
  assembly: {
    type: "union", radius: 5.6,
    children: [
      "trunk",
      {
        type: "difference", radius: 0.4,
        children: [
          {
            // The rim of the nostril is round. The other cuts are sharp.
            type: "difference", radius: 1,
            children: [
              {
                type: "union", radius: 2.8,
                children: [
                  "head",
                  {
                    type: "pair", radius: 0,
                    child: "ear",
                  },
                  "lips",
                  {
                    type: "pair", radius: 0,
                    child: "lids",
                  },
                ],
              },
              {
                type: "pair", radius: 0,
                child: "nostril",
              },
            ],
          },
          {
            type: "pair", radius: 0,
            child: "globe",
          },
          "lipSlit",
          // Drawn from the size of the mouth where the surface is built.
          "mouth.sac",
        ],
      },
      {
        type: "pair", radius: 0,
        child: {
          type: "union", radius: 5.6,
          children: [
            "arm",
            // The skin in the fold between the arm and the trunk is drawn here alone.
            "armpit",
            {
              type: "union", radius: 2.8,
              children: [
                {
                  type: "union", radius: 1,
                  children: [
                    "thumb",
                    "thumbNail",
                  ],
                },
                {
                  type: "union", radius: 1,
                  children: [
                    "index",
                    "indexNail",
                  ],
                },
                {
                  type: "union", radius: 1,
                  children: [
                    "middle",
                    "middleNail",
                  ],
                },
                {
                  type: "union", radius: 1,
                  children: [
                    "ring",
                    "ringNail",
                  ],
                },
                {
                  type: "union", radius: 1,
                  children: [
                    "pinky",
                    "pinkyNail",
                  ],
                },
                // The skin between two fingers is drawn here alone. The fingers end inside.
                "thumbWeb",
                "indexWeb",
                "middleWeb",
                "ringWeb",
              ],
            },
          ],
        },
      },
      {
        type: "pair", radius: 5.6,
        child: {
          type: "union", radius: 5.6,
          children: [
            "leg",
            {
              type: "union", radius: 2.8,
              children: [
                {
                  type: "union", radius: 1,
                  children: [
                    "bigtoe",
                    "bigtoeNail",
                  ],
                },
                {
                  type: "union", radius: 1,
                  children: [
                    "indextoe",
                    "indextoeNail",
                  ],
                },
                {
                  type: "union", radius: 1,
                  children: [
                    "middletoe",
                    "middletoeNail",
                  ],
                },
                {
                  type: "union", radius: 1,
                  children: [
                    "ringtoe",
                    "ringtoeNail",
                  ],
                },
                {
                  type: "union", radius: 1,
                  children: [
                    "littletoe",
                    "littletoeNail",
                  ],
                },
              ],
            },
          ],
        },
      },
    ],
  },
};
