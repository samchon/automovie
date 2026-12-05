import type { EquineSwimStrokeEnd } from "./EquineSwimStrokeEnd";
import type { IEquineSwimStrokeEnd } from "./IEquineSwimStrokeEnd";

/**
 * The joint extremes and their phases. Angles are the studies' Table 2
 * swimming means: fore elbow 52.8/125.9, carpus 60.9/156.7, fetlock
 * 111.4/188.3; hind stifle 60.5/111.5, tarsus 43.7/154.7, fetlock 76.8/188.9
 * (flexion/extension). Measured phase anchors are the fetlock's extension at
 * the cycle start and the protraction spans above. Phases named only as
 * early, mid or late in a phase are authored at its quarter, half and end;
 * the hind order inside mid protraction and mid retraction is the hindlimb
 * study's stated order, its phases authored. The humerus and femur slopes are
 * authored: the humerus from 55 degrees back to 25 back, the femur from 5
 * forward to 35 forward, protracted at the end of protraction and retracted
 * at the end of retraction.
 */
export const EQUINE_SWIM_STROKE_EVENTS: Readonly<Record<EquineSwimStrokeEnd, IEquineSwimStrokeEnd>> = {
  fore: {
    swing: { flexion: -55, extension: -25, flexed: 0.135, extended: 0.73 },
    upper: {
      flexion: 52.8,
      extension: 125.9,
      flexed: 0.135 + (0.73 - 0.135) / 2,
      extended: 0.135,
    },
    middle: {
      flexion: 60.9,
      extension: 156.7,
      flexed: 0.135 + (0.73 - 0.135) / 4,
      extended: 0.135,
    },
    lower: { flexion: 111.4, extension: 188.3, flexed: 0.73, extended: 0 },
  },
  hind: {
    swing: { flexion: 5, extension: 35, flexed: 0, extended: 0.8 / 1.2 },
    upper: { flexion: 60.5, extension: 111.5, flexed: 0.3, extended: 0.86 },
    middle: { flexion: 43.7, extension: 154.7, flexed: 0.58, extended: 0.8 },
    lower: { flexion: 76.8, extension: 188.9, flexed: 0.36, extended: 0.86 },
  },
};
