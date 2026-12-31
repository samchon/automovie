import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Foot without its toes, from the heel under the ankle to the ball round the second metatarsal.
 *
 * Among adults this skin differs little beside its girths, so all share it. ESTIMATE:
 * the places are those of the named muscles and bones, and the shares were fitted to
 * one woman.
 *
 * The section at the ball carries the stated breadth itself. Derived: its middle lies as far
 * from the second metatarsal head as the middle of the breadth does, 0.5 - 0.4459 of it. The
 * heads of the first and the fifth metatarsal and the muscle behind the latter only round its
 * sides, or the skin between them would lie flat. The skin closes before the ball by its round
 * end. A girth that fell there as well would swell the foot behind the ball beyond its tape.
 */
export const HUMAN_FOOT_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.261, girth: { ballOfFootCircumference: 0.802 }, ratio: 1.161, square: 0.143, side: -0.39, front: -0.354 },
    { place: -0.043, girth: { ballOfFootCircumference: 0.905 }, ratio: 0.857, square: 0.143, side: -0.317, front: -0.193, calipers: ["heelBreadth"] },
    { place: 0.173, girth: { ballOfFootCircumference: 1.09 }, ratio: 0.741, square: 0.143, side: -0.228, front: -0.131 },
    { place: 0.413, girth: { ballOfFootCircumference: 1.027 }, ratio: 0.631, square: 0.143, side: -0.177, front: 0 },
    { place: 0.68, girth: { ballOfFootCircumference: 0.979 }, ratio: 0.53, square: 0.143, side: -0.17, front: 0.085 },
    { place: 0.82, girth: { ballOfFootCircumference: 0.975 }, ratio: 0.48, square: 0.143, side: -0.155, front: 0.08 },
    // The survey tapes and spans the ball over the first and the fifth head. Derived: their line passes 0.031 of the foot's
    // length behind the joint of the second toe, which is 0.06 of this bone. The heads bear the foot, so its middle lies low enough for the
    // sole to reach the ground here. At 0.066 it hung 1.3 mm (average woman) and 1.7 mm (average man) over it, between the outer edge and the end.
    // These seed values precede projection onto the person's outer heads and the standing tape fit.
    // ESTIMATE: the smooth section supplies the arc lost to the 36 chords of the drawing.
    // A regular ring has arc to chord ratio (pi / 36) / sin(pi / 36). The skin still meets the same breadth.
    { place: 0.94, girth: { ballOfFootCircumference: 1.00127 }, ratio: 0.455, square: 0.143, side: -0.14, front: -0.09, calipers: ["ballBreadth"] },
    // Own: under the webs of the toes the closing end lies midway between the back of the foot and its sole. Lower, it came out between
    // the toes at the sole. ESTIMATE for adults of both sexes, read on the average woman and man.
    // Centre that end on the bone. The pad must bear the weight before the toe webs on broad feet too.
    { place: 1.1, girth: { ballOfFootCircumference: 0.8 }, ratio: 0.44, square: 0.143, side: -0.15, front: 0 },
  ],
  swellings: {
    instep: { place: 0.183, direction: 81.4, height: 0.902, above: 0.245, below: 0.367, width: 43.8 },
    navicular: { place: 0.127, direction: 3.4, height: 0.083, above: 0.112, below: 0.34, width: 21.5 },
    // The inner arch is highest under the navicular bone and the first cuneiform. ESTIMATE for all builds, sexes and ages.
    archHollow: { place: 0.38, direction: 313, height: -0.2, above: 0.23, below: 0.23, width: 33.4 },
    fifthMetatarsalBase: { place: 0.494, direction: 207.3, height: 0.329, above: 0.328, below: 0.448, width: 23 },
    heelPad: { place: -0.284, direction: 279.4, height: 0.365, above: 0.108, below: 0.51, width: 122.6 },
    calcaneus: { place: -0.08, direction: 208.8, height: 0.225, above: 0.242, below: 0.357, width: 32 },
    abductorDigitiMinimi: { place: 0.8, direction: 196.9, height: 0.12, above: 0.3, below: 0.143, width: 25 },
    halluxBall: { place: 0.978, direction: 344.4, height: 0.08, above: 0.16, below: 0.103, width: 32.9 },
    littleBall: { place: 0.98, direction: 189.1, height: 0.1, above: 0.14, below: 0.114, width: 30 },
    // A standing foot bears on the heads of the metatarsals, so the pad is thickest on their line. At 0.853 it stood 30 mm behind them, and the
    // heads hung 2 to 3 mm over the ground. Derived: its end under the toes stays where it was.
    metatarsalPad: { place: 0.94, direction: 255.1, height: 0.207, above: 0.374, below: 0.253, width: 72.2 },
    extensorTendons: { place: 0.637, direction: 55, height: 0.212, above: 0.161, below: 0.4, width: 47.6 },
  },
  reach: { from: -0.42, root: -0.42, to: 1.17, depth: 0, round: [{ from: -0.043, to: -0.42, power: 2.4 }, { from: 0.99, to: 1.17, power: 2 }], lean: { from: 0.446, to: 1.045 } },
};
