# src/templates/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.bone

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`bone` delegates directly to `src/internal/templates/weapons/armourBone.ts#armourBone`, mapping the authored armour `kind` and optional `side` (defaulting to `"left"`) to the bone name string using conditional branches (`"head"` for helmets, `"chest"` for `cuirass`/`mail`, and `${side}Hand`/`${side}Forearm`/`${side}Shin` for limb pieces). It declares no geometry, performs no numeric, fit, mass or clearance calculation, and stores no state.

- satisfied: true

# src/templates/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareArmourPart.ts#declareArmourPart`, resolving `kind` directly or from `form` (`kindOfForm`) and catalogue presets from `src/internal/templates/weapons/ARMOUR_MODELS_DATA.ts#ARMOUR_MODELS_DATA`, composing `shell` (dome with `wall: thickness` and `rim` latitude for helmets, hollow box for torso and limb pieces), leather `lining` or `strap` bound to `colors.leather`, optional `visor` (`closedHelmet`, driven by `build.visor`), `brim` (`brimmedHelmet`, scaled by `build.crown`), hinged `openingPlate` (`cuirass`/`vambrace`/`greave`, driven by `build.opening`), or `fingers`/`thumb` (`gauntlet`, driven by `build.hand` with `thumb` mirrored by `side`), and wear/yoke/open/visor contact sites via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `form`, `model`, `side`, `width`, `height`, `depth`, `thickness`, `kg`, `mail`, `build` and `colors` pass unchanged using only symbolic `AutoMovieArchetypeMeasure` expressions, and `BANDS.cuirass.thickness` keeps the sourced gauge band data. Geometry, mass allocation, kinematics and findings belong to Compiler, Geometry and Kinematics.

- satisfied: true
