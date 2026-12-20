/** Synthetic fixture inputs in metres and kilograms for mounted fixtures. */
export const MOUNTED_FIXTURE_INPUTS = {
  bar: {
    high: { kind: "high", mass: 60 },
    grab: { kind: "grab", mass: 2.5 },
    rail: { kind: "rail", length: 2, mass: 15 },
  },
  bellFrame: {
    width: 1.55,
    depth: 1.3,
    height: 2.75,
    mass: 155,
  },
  board: {
    whiteboard: { kind: "whiteboard", mass: 18 },
    blackboard: { kind: "blackboard", mass: 24 },
    noticeBoard: { kind: "noticeBoard", mass: 8 },
  },
  cellFront: {
    mass: 7.5,
  },
  climbingHold: {
    width: 0.14,
    rise: 0.045,
    depth: 0.11,
    mass: 0.6,
  },
  loadingTower: {
    width: 2.2,
    depth: 2.3,
    platformHeight: 2.7,
    gangwayDepth: 0.95,
    mass: 200,
  },
  switch: {
    rocker: {
      kind: "rocker",
      size: 0.105,
      width: 0.04,
      travel: 0.003,
      mass: 0.075,
    },
    button: {
      kind: "button",
      size: 0.025,
      width: 0.025,
      travel: 0.002,
      mass: 0.075,
    },
  },
} as const;
