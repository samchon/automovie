import type { IShown } from "./IShown";
import { pair } from "./pair";

/** Faces that go with a gesture, at its fullest. All weights are chosen. */
export const FACES = {
  smile: pair({ mouthSmile: 0.56, cheekSquint: 0.49, eyeSquint: 0.34 }),
  grin: { ...pair({ mouthSmile: 0.86, mouthUpperUp: 0.24, cheekSquint: 0.76, eyeSquint: 0.52 }), jawOpen: 0.27 },
  stern: pair({ browDown: 0.55, eyeSquint: 0.43, mouthPress: 0.3 }),
  sly: { mouthSmileLeft: 0.25, mouthSmileRight: 0.6, mouthDimpleRight: 0.3, mouthClose: 0.3, ...pair({ eyeSquint: 0.45, browDown: 0.25 }) },
  serene: { ...pair({ eyeBlink: 1 }), mouthClose: 0.15 },
  imploring: { ...pair({ browInnerUp: 0.8, eyeWide: 0.2, mouthFrown: 0.25 }), jawOpen: 0.1 },

  /** Beaten. The eyes that look down with it are joints of their own. */
  defeated: { ...pair({ browInnerUp: 0.51, mouthFrown: 0.55, eyeDroop: 0.47 }), mouthShrugLower: 0.38 },
  determined: pair({ browDown: 0.35, mouthPress: 0.45, nostrilDilate: 0.3 }),

  /** Faces that somebody carries along. */
  content: pair({ mouthSmile: 0.2, cheekSquint: 0.1 }),
  smirk: { mouthSmileLeft: 0.1, mouthSmileRight: 0.4, mouthDimpleRight: 0.25, ...pair({ eyeSquint: 0.25 }) },
  worried: pair({ browInnerUp: 0.55, mouthPress: 0.35, eyeWide: 0.15 }),
  alert: { ...pair({ eyeWide: 0.3, browOuterUp: 0.15 }), mouthClose: 0.15 },
  scowling: pair({ browDown: 0.8, eyeSquint: 0.35, noseSneer: 0.3, mouthPress: 0.6, nostrilDilate: 0.4 }),
  panting: { ...pair({ eyeDroop: 0.4, browInnerUp: 0.35, mouthStretch: 0.15 }), jawOpen: 0.35 },
  bleary: { ...pair({ eyeDroop: 0.55, browOuterUp: 0.2 }), jawOpen: 0.12 },
  strained: { ...pair({ browDown: 0.3, mouthPress: 0.3 }), browInnerUp: 0.2 },

  /** An idea. */
  eureka: { ...pair({ browOuterUp: 0.7, eyeWide: 0.4, mouthSmile: 0.3 }), browInnerUp: 0.7, jawOpen: 0.15 },
  impatient: { ...pair({ browOuterUp: 0.55, mouthPress: 0.3 }), browInnerUp: 0.3, mouthPucker: 0.3 },
  yawn: { ...pair({ mouthStretch: 0.3, eyeBlink: 0.9, eyeSquint: 0.5 }), jawOpen: 0.85, browInnerUp: 0.3 },

  /** Lips pursed behind a finger: quietly, at once, and between two who share a secret. */
  hush: { mouthPucker: 0.55, mouthFunnel: 0.15 },
  hushUrgent: { ...pair({ eyeWide: 0.55, browOuterUp: 0.35 }), mouthPucker: 0.55, mouthFunnel: 0.15, browInnerUp: 0.35 },
  hushConspiratorial: { ...pair({ browOuterUp: 0.5, eyeSquint: 0.3 }), mouthPucker: 0.55, mouthFunnel: 0.15 },
  listening: { ...pair({ eyeSquint: 0.45, browDown: 0.3 }), browInnerUp: 0.2, jawOpen: 0.05 },
  thoughtful: { ...pair({ browDown: 0.3, eyeSquint: 0.2 }), mouthPucker: 0.15 },

  /** At the end of one's patience, and behind a headache. The lids are shut in both. */
  exasperated: pair({ eyeBlink: 1, eyeSquint: 0.5, browDown: 0.6, mouthPress: 0.3 }),
  aching: { ...pair({ eyeBlink: 1, eyeSquint: 0.6, browDown: 0.6 }), browInnerUp: 0.2, jawOpen: 0.08 },

  /** A smile that asks for pardon. */
  sheepish: { ...pair({ mouthSmile: 0.35, mouthPress: 0.35 }), browInnerUp: 0.35 },
  kiss: { ...pair({ eyeBlink: 0.9 }), mouthPucker: 0.7 },

  /** Hoping against hope: the lids squeezed, the lip bitten. */
  hopeful: { ...pair({ eyeBlink: 0.95, eyeSquint: 0.5 }), browInnerUp: 0.5, lipBiteLower: 0.5 },

  /** A sudden fright, and a sudden pain. */
  startled: { ...pair({ eyeWide: 0.7, browOuterUp: 0.6 }), browInnerUp: 0.6, jawOpen: 0.4 },
  pained: { ...pair({ browDown: 0.7, eyeSquint: 0.8, cheekSquint: 0.6, mouthStretch: 0.5 }), jawOpen: 0.2 },

  /** A breath blown on cold hands. */
  blowing: { mouthFunnel: 0.5, mouthPucker: 0.3, cheekPuff: 0.3 },
} as const satisfies Record<string, IShown>;
