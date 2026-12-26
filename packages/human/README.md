# `@automovie/human`

Generate a person from measurements and appearance parameters. The rigid figure used for motion checks and the realistic skin share one skeleton, joint limits and contact sites. The same body supplies the measurements for garment fitting.

## Estimate body measurements

Supply the observations you have and a survey prior for missing body dimensions. In this example stature is in millimetres and mass is in kilograms.

```ts
import { AutoMovieHumanParameters } from "@automovie/human";

const person = AutoMovieHumanParameters.estimateBody(
  { sex: "female", stature: 1650 },
  { type: "mass", ageYears: 32, massKg: 62 },
);

if (person.success) console.log(person.value.inferred.length);
else console.error(person.errors);
for (const warning of person.warnings ?? []) console.warn(warning);
```

Read `observed`, `inferred` and `missing` separately. A survey prediction describes people with similar measurements and cannot establish an individual's dimensions.

For a full parameter record with a head, use `AutoMovieHumanParameters.resolve`. Keep the author and estimate identities separate so `AutoMovieHumanParameters.replay` can reproduce the resolution without turning predictions into observations. Use `decode` to read an external parameter document.

## Use the figure in a scene

The [adult example](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/examples/adult.ts) builds an `IAutoMovieHumanInput` for the [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md). `AutoMovieHumanModel` prepares rig and site data. The [package root](src/index.ts) also exports body generation, hair, anatomy and skeleton operations.

[Recovery](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way) estimates inputs from confirmed photo marks. [Physics](https://github.com/samchon/automovie/blob/master/packages/physics/README.md) fits cloth to the wearer. [Kinematics](https://github.com/samchon/automovie/blob/master/packages/kinematics/README.md) solves the motion, and [render](https://github.com/samchon/automovie/blob/master/packages/render/README.md) draws the posed figure.
