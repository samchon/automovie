/**
 * The guide of a weight stack whose author states none of its sizes, metres.
 *
 * `rod` is the diameter of a guide rod, `cable` that of the cable and
 * `pulleyWidth` the breadth of a pulley.
 *
 * @reference Life Fitness Pro Series User Manual, page 7,
 *   https://www.manualsdir.com/manuals/166239/life-fitness-pro-series.html?page=7:
 *   guide rods of 3/4 inch and a cable of 3/16 inch.
 * @reference IDC Select CIP4500-0.250,
 *   https://kscdirect.com/itemDetail/6604957/cip4500-0-250-cable-idler-pulley-composite:
 *   a cable pulley 4 1/2 inches across with a face of 0.65 inch.
 */
export const STACK_GUIDE: Readonly<{ rod: number; cable: number; pulleyWidth: number }> = {
  rod: 0.75 * 0.0254,
  cable: (3 / 16) * 0.0254,
  pulleyWidth: 0.65 * 0.0254,
};
