# `@automovie/human`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/human.svg)](https://www.npmjs.com/package/@automovie/human) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/human.svg)](https://www.npmjs.com/package/@automovie/human) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Builds a person's body from measurements: the skeleton, the surfaces that touch the world and the body's proportions. By default AutoMovie draws this body as a figure of plain blocks over its skeleton. The same parameters also generate a realistic skin.

A production made by `npx automovie create` already depends on this package. Install it yourself to build bodies for your own motion or drawing code.

## Example

Estimate the measures of a person that nobody took.

```ts
import { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

declare const params: IAutoMovieHumanParameters; // measurements in millimetres

const person = AutoMovieHumanParameters.resolve(params, {
  type: "mass",
  ageYears: 32,
  massKg: 78, // kilograms
});
```

A session of `@automovie/compiler` builds the body from the same parameters. `@automovie/motions` performs actions on this body, and `@automovie/render` draws it.

## Upgrading an older production

Twelve things change on a realistic skin that an older production already describes.

- `appearance.skin.seed` now also places the uneven colour of the face, so a production that states a seed gets another arrangement of the same strength. Leave the seed out to keep the arrangement of older versions.
- The colour of the lips continues a few millimetres behind their edge, so the narrow gap between resting lips follows the person's own colour.
- The lighter skin of palms and soles passes into the skin around it over a soft band. It ended at a hard edge before.
- Freckles, moles and spots that overlap no longer become darker than the `contrast` that you state for one of them.
- `appearance.skin.freckles`, `moles` and `acne` are gone. State `marks.freckle`, `marks.mole` and `marks.blemish` instead, whose `amount` runs from 0 to 1, and place a single mark with `placed`. Saved schema version 1 identities still open through `AutoMovieHumanParameters.decode(text, "auto")`, which maps `freckles`, `moles`, `acne` and a flat `head.face.eyeGlobe` to their version 2 fields beside the schema finding.
- The skin under the eyes is as dark as before, and slightly redder than the cheek instead of greyer.
- The lips pass into the skin around them over a millimetre or two, without the pale specks that could show inside their edge.
- A nail ends in a narrow light edge that follows its own border. A blunt white patch stood at its tip before.
- `piecesChord` of a skin's construction is gone. State `accuracy` in metres instead, the greatest error of a point of the drawn skin. It now decides the detail of the whole skin and of the mouth. Without it the skin is exact to a tenth of a millimetre.
- `stats` of a skin instance is gone. Read `poseRevision` for the number of poses that it took. The other two counters were always zero.
- A bent knee turns the shin about the shin's own length. The turn swung the shin sideways before.
- Each toe takes the skin around its own bones. The skin between the toes and at the ball of the foot follows them a little differently.

## Learn more

[Staging in 3D](https://automovie.dev/docs/film/staging/) explains how people and objects are built. The [API documents](https://automovie.dev/api/modules/_automovie_human.html) list every export.
