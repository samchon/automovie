# @automovie/human

Prepares a person's body from typed measurements: a skeleton, a contact profile, joint placements and anthropometry, in metres. `@automovie/motions` performs actions on that body, and `@automovie/render` draws it.

## Prepare a body

Describe the person with `IAutoMovieHumanParameters` from `@automovie/interface`. Its body and head dimensions are millimetres.

```ts
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

declare const params: IAutoMovieHumanParameters; // the person's measurements

const body = AutoMovieHumanCanonicalBody.prepare(params, {
  id: "a", // names the skeleton and the profile
  mass: 78, // kilograms
});
```

`prepare` returns the body in the canonical T-pose: its `skeleton`, contact `profile`, Human `joints` and `anthropometry`. Prepare it once per performer and reuse it.

For typia validation or schema generation, use `IAutoMovieHumanParametersSchema` and the other `*Schema` types from this package. They add unit and range metadata to the same input shapes.

## Use the body

- Perform actions: pass `skeleton`, `profile` and `anthropometry` in order.
  - They go to `AutoMovieMotionHumanBody.create` from `@automovie/motions`.
- Read joint centres under a pose with `AutoMovieHumanCanonicalBody.place`.
- Draw the body with `AutoMovieRenderHumanPolygon` from `@automovie/render`.

```ts
import type { IAutoMoviePose } from "@automovie/interface";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import * as THREE from "three";

const drawing = AutoMovieRenderHumanPolygon.build(
  AutoMovieHumanCanonicalBody.display(body),
  { profile: body.profile },
);
const figure = new THREE.Group();
figure.matrixAutoUpdate = false;
figure.matrix.fromArray([...AutoMovieHumanCanonicalBody.REFLECTION]);
figure.add(drawing.object);

// Each frame, such as a pose a motions performance reads at a film second.
declare const pose: IAutoMoviePose;
drawing.setPose(AutoMovieHumanCanonicalBody.display(body, pose));
```

`display` gives the bones in Human's frame, and `REFLECTION` on their parent maps them into the scene's frame. For many frames, call `prepareDisplay(body)` once and pass `{ posed: prepared.posed(pose) }` to `setPose`.
