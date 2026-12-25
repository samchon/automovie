# src/skeleton/pose/AutoMovieHumanJawPose.ts#AutoMovieHumanJawPose.opening

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 2 files of its import closure (`AutoMovieHumanJawPose.ts`, `humanJawOpening.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. The method is the plane circle of the incisors about the jaw's hinge (chord and cosine rule, `src/internal/skin-rig/humanJawFlexion.ts`), with reach, phase and distance measured on the same person in millimetres.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/skin-rig/humanJawOpening.ts:13` (`Math.sin`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/skin-rig/readHumanJawPose.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/skeleton/pose/AutoMovieHumanJawPose.ts#AutoMovieHumanJawPose.read

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 3 files of its import closure (`AutoMovieHumanJawPose.ts`, `readHumanJawPose.ts`, `reachHumanJaw.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. The method is the plane circle of the incisors about the jaw's hinge (chord and cosine rule, `src/internal/skin-rig/humanJawFlexion.ts`), with reach, phase and distance measured on the same person in millimetres.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/skin-rig/readHumanJawPose.ts:36` (`Math.asin`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/skin-rig/readHumanJawPose.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/skeleton/pose/AutoMovieHumanJawPose.ts#AutoMovieHumanJawPose.readSeparation

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 4 files of its import closure (`AutoMovieHumanJawPose.ts`, `readHumanJawSeparation.ts`, `humanJawFlexion.ts`, `reachHumanJaw.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. The method is the plane circle of the incisors about the jaw's hinge (chord and cosine rule, `src/internal/skin-rig/humanJawFlexion.ts`), with reach, phase and distance measured on the same person in millimetres.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/skin-rig/humanJawFlexion.ts:21` (`Math.asin`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/skin-rig/readHumanJawPose.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/skeleton/pose/AutoMovieHumanJawPose.ts#AutoMovieHumanJawPose.separation

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 3 files of its import closure (`AutoMovieHumanJawPose.ts`, `humanJawSeparation.ts`, `humanJawCircleDistance.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. The method is the plane circle of the incisors about the jaw's hinge (chord and cosine rule, `src/internal/skin-rig/humanJawFlexion.ts`), with reach, phase and distance measured on the same person in millimetres.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/skin-rig/humanJawCircleDistance.ts:8` (`Math.hypot`), `src/internal/skin-rig/humanJawCircleDistance.ts:10` (`Math.sin`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/internal/skin-rig/readHumanJawPose.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
