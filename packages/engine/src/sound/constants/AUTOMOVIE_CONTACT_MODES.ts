import type { AutoMovieAcousticMaterial } from "@automovie/interface";

/*
 * Fixed table of contact foley synthesis, `productionContactVoice`.
 *
 * The model is modal synthesis of impact sounds (van den Doel, Kry and Pai
 * 2001, "FoleyAutomatic: physically-based sound effects for interactive
 * simulation and animation", SIGGRAPH): a struck body rings as a sum of damped
 * sinusoids, and each mode of frequency f decays with amplitude time constant
 * 1 / (π f η), where η is the material's loss factor. Damping that rises with
 * frequency is the cue listeners identify material by (Klatzky, Pai and
 * Krotkov 2000, "Perception of material from contact sounds", Presence 9(4)).
 *
 * A rigid body is modelled as a free-free Euler-Bernoulli beam of thickness
 * `slenderness` times its length L. Its mode n rings at
 * (β_n² / 2π) · c · slenderness / (√12 · L), with c = √(E / ρ) the material's
 * bar wave speed and β_n the roots of cos β · cosh β = 1. Pitch therefore falls
 * as 1 / L for geometrically similar bodies. `beamRoots` are those roots, and
 * `beamGains` the relative mode amplitudes, which fall as 1 / n normalized to a
 * unit sum. They are design choices of the generator, standing in for the
 * strike-point dependence of real excitation.
 *
 * Wave speeds come from typical moduli and densities: wood along the grain
 * 10 GPa at 600 kg/m³ (USDA Wood Handbook, FPL-GTR-282), moulded polymer
 * 3 GPa at 1200 kg/m³, granite 50 GPa at 2700 kg/m³, steel 200 GPa at
 * 7850 kg/m³ and soda-lime glass 70 GPa at 2500 kg/m³. Loss factors are
 * representative room-temperature values of the same families. `contactSeconds`
 * approximates the Hertz contact duration of a decimetre body struck at about
 * 1 m/s; the struck pair's contact lasts as long as its softest participant's.
 *
 * `soft` has no ringing body: flesh, cloth and rubber damp their own waves
 * within a period, so they sound as the contact pulse and a low thud whatever
 * their size. Its row keeps the engine's earlier fixed contact voice, a 115 Hz
 * thud whose tone and noise decay with a 44 ms time constant, so a production
 * that declares no acoustic class keeps the sound it had.
 *
 * `referenceSizeMeters` stands in for an unmeasured size, `referenceSpeed` is
 * the impact speed of unit level, and modes below `audibleHz` or at or above
 * the mix's Nyquist frequency are not synthesized.
 */
export const AUTOMOVIE_CONTACT_MODES: Readonly<IAutomovieContactModes> = {
  referenceSizeMeters: 0.3,
  referenceSpeed: 1,
  audibleHz: 20,
  noiseShare: 0.45,
  slenderness: 0.05,
  beamRoots: [4.730041, 7.853205, 10.995608, 14.137165],
  beamGains: [0.48, 0.24, 0.16, 0.12],
  materials: {
    soft: {
      kind: "thud",
      hz: 115,
      decaySeconds: 0.044,
      contactSeconds: 0.044,
    },
    wood: {
      kind: "beam",
      waveSpeed: 4082,
      lossFactor: 0.01,
      contactSeconds: 0.001,
    },
    plastic: {
      kind: "beam",
      waveSpeed: 1581,
      lossFactor: 0.03,
      contactSeconds: 0.001,
    },
    stone: {
      kind: "beam",
      waveSpeed: 4303,
      lossFactor: 0.005,
      contactSeconds: 0.0003,
    },
    metal: {
      kind: "beam",
      waveSpeed: 5048,
      lossFactor: 0.001,
      contactSeconds: 0.0002,
    },
    glass: {
      kind: "beam",
      waveSpeed: 5292,
      lossFactor: 0.002,
      contactSeconds: 0.0002,
    },
  },
};

interface IAutomovieContactModes {
  /*
   * Size in metres of a participant whose model has no measurable extent.
   */
  referenceSizeMeters: number;

  /*
   * Impact speed in metres per second mixed at unit amplitude, and the speed
   * of a contact whose participants have no sampled motion.
   */
  referenceSpeed: number;

  /*
   * Lowest synthesized mode frequency in Hz.
   */
  audibleHz: number;

  /*
   * Amplitude of the seeded contact-noise burst against unit mode gain.
   */
  noiseShare: number;

  /*
   * Beam thickness over length.
   */
  slenderness: number;

  /*
   * Free-free beam roots β_n of cos β · cosh β = 1, lowest first.
   */
  beamRoots: readonly number[];

  /*
   * Relative amplitude of each beam mode, aligned with beamRoots.
   */
  beamGains: readonly number[];

  /*
   * Synthesis row of each acoustic class.
   */
  materials: Readonly<
    Record<AutoMovieAcousticMaterial, IAutomovieContactModes.IMaterial>
  >;
}

namespace IAutomovieContactModes {
  export type IMaterial = IThud | IBeam;

  /*
   * A damped body heard as one fixed low mode.
   */
  export interface IThud {
    kind: "thud";

    /*
     * Mode frequency in Hz, independent of size.
     */
    hz: number;

    /*
     * Amplitude decay time constant of the mode, in seconds.
     */
    decaySeconds: number;

    /*
     * Contact duration, the noise burst's decay time constant, in seconds.
     */
    contactSeconds: number;
  }

  /*
   * A rigid body ringing with free-free beam modes.
   */
  export interface IBeam {
    kind: "beam";

    /*
     * Bar wave speed √(E / ρ) in metres per second.
     */
    waveSpeed: number;

    /*
     * Dimensionless loss factor η.
     */
    lossFactor: number;

    /*
     * Contact duration, the noise burst's decay time constant, in seconds.
     */
    contactSeconds: number;
  }
}
