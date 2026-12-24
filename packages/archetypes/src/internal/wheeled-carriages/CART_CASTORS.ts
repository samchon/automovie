/** A trolley's four castors, `left` on `+X` and `front` on `+Z`. */
export const CART_CASTORS = [
  {
    id: "front-left",
    side: 1,
    end: 1,
    swivel: "frontLeftSwivel",
    roll: "frontLeftSpin",
  },
  {
    id: "front-right",
    side: -1,
    end: 1,
    swivel: "frontRightSwivel",
    roll: "frontRightSpin",
  },
  {
    id: "rear-left",
    side: 1,
    end: -1,
    swivel: "rearLeftSwivel",
    roll: "rearLeftSpin",
  },
  {
    id: "rear-right",
    side: -1,
    end: -1,
    swivel: "rearRightSwivel",
    roll: "rearRightSpin",
  },
] as const;
