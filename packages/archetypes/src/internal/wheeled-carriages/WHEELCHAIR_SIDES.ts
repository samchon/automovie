/** A chair's two sides, `left` on `+X`. */
export const WHEELCHAIR_SIDES = [
  {
    side: "left",
    sign: 1,
    outer: "max",
    inner: "min",
    hinge: "footplateHingeLeft",
    swivel: "leftCasterSwivel",
    roll: "leftCasterSpin",
  },
  {
    side: "right",
    sign: -1,
    outer: "min",
    inner: "max",
    hinge: "footplateHingeRight",
    swivel: "rightCasterSwivel",
    roll: "rightCasterSpin",
  },
] as const;
