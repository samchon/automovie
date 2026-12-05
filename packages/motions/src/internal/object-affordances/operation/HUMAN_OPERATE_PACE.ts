/**
 * The pace of each mechanism's movement (provisional): a button's press in
 * 0.25 s, a knob at 180 degrees a second, a slider at 0.4 m/s, a door's
 * handle at 0.6 m/s along its arc.
 */
export const HUMAN_OPERATE_PACE: Readonly<IPACEItem> = {
  press: 0.25,
  turn: 180,
  slide: 0.4,
  swing: 0.6,
};

type IPACEItem = {
  press: number;
  turn: number;
  slide: number;
  swing: number;
};
