/**
 * How far a fingertip's pulp yields where its pad bears on a rigid surface,
 * metres: 1.83 mm, the index pulp's displacement at 1 N pressed by a flat
 * plate at 0 deg, tapping at 0.5 Hz (Serina, Mote and Rempel 1997, J.
 * Biomech. 30(10):1035, as Cabibihan et al. 2009, "Towards humanlike social
 * touch for sociable robotics and prosthetics", arXiv:0909.3559, Table 2,
 * tabulate it; 2.91 mm at 4 N). The pulp is compliant below 1 N and
 * stiffens fast past it, and a pinch lifting a small item bears well under
 * it, so a pad pressing its support sinks this far at most.
 */
export const HUMAN_GRIP_PAD: number = 0.00183;
