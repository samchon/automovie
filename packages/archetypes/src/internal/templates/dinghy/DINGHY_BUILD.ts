import type { IDinghyBuild } from "./IDinghyBuild";

export const DINGHY_BUILD: Readonly<IDinghyBuild> = {
  stern: { half: 0.39, keel: -0.5 },
  flat: { aft: 0.3, fore: 0.17 },
  entry: { along: 0.38, half: 0.32, keel: -0.625 },
  bow: { half: 0.014, keel: 0.39 },
  section: { chine: 0.76, flat: 0.44, inner: 0.94, strip: 0.06 },
  floor: { aft: { along: 0.42, half: 0.42 }, fore: { along: 0.2, half: 0.47 } },
  slide: 0.004,
  fit: 0.001,
  boardHead: 0.05,
  rudder: { over: 0.1, low: 0.07, deep: 0.1, pins: [0.08, 0.24], pin: 0.016, lap: 0.01 },
  tiller: { thick: 0.042, root: 0.045, tip: 0.11, lap: 0.05 },
  extension: { swing: 120, raise: 90, lower: 20, grip: 0.6, hold: 2 / 3 },
  rig: { over: 0.08, hounds: 0.6, seam: 0.29, cloth: 0.012, stay: 0.006, under: 0.03, abaft: 0.15, jib: [0.06, 0.9] },
  sheet: { block: 0.098, post: 0.024, up: 0.11, ahead: -0.05, handUp: 0.68, handAhead: 0.45, spare: 0.08, swing: 180, raise: 40, lower: 60 },
};
