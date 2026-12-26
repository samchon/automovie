# `@automovie/kinematics`

Kinematics turns staging statements into continuous motion for a declared rig. It reads links, joints, limits, sites and channels from the rig. The same operations can move a person, a vehicle or an articulated prop.

[Motion templates](https://github.com/samchon/automovie/blob/master/packages/motions/README.md) describe actions. The [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) resolves declarations and calls the [kinematics services](src/services/index.ts) to coordinate clocks, time paths, solve poses and check the resulting movement against the requested contacts, support and clearance.

## Read a compiled motion

Use `AutoMovieKinematicsMotionPlaying.prepare` once for a motion. The reader evaluates its curves at the requested seconds in any order.

```ts
import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

export function sample(motion: IAutoMovieStagedMotion, second: number) {
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!reader.success) return reader;
  return reader.value.read({ second, rates: true });
}
```

At a discontinuity, the default reading takes the state on the right. Request the left side to inspect the state immediately before the change. Sampling evaluates the stored motion. Read the staging report to learn which constraints it met.

## Fit an imported take

[Exchange](https://github.com/samchon/automovie/blob/master/packages/exchange/README.md) decodes the source and prepares a clip and its links. Pass them to `AutoMovieKinematicsClipFitting.fit` with the destination rig, body ID, starting instant, mapping and tolerance. The result describes the movement as staging statements.
