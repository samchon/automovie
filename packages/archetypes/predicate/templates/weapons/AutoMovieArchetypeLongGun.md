# src/templates/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareLongGunPart.ts#declareLongGunPart`, resolving `model` presets (`r0977hb`, `r0979`, `cr6921`, `shortLand`, `m1903`, `kar98k`) via `MODEL_DEFAULTS` using `AutoMovieArchetypeUnits` before falling back to kind defaults, and emitting `barrel`, `stock`, `foreEnd`, sliding `trigger`, and kind-specific parts and distinct feature-placed sites (`carbine`, `shotgun`, `musket` with distinct `bayonet`/`bayonetEntry`/`cock`/`frizzen`/`pan`/`pipe`/`ramrod`/`spur`, `rifle` with distinct `bolt`/`boltSlide`/`chamber`/`magazine`, and `leverAction` with distinct `action`/`chamber`/`ejection`/`hammer`/`lever`) via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `model`, `length`, `barrel`, `kg` and `colors` pass unchanged without local solving or hidden calculations. Geometry, mass allocation, kinematics and findings belong to Compiler, Geometry and Kinematics.

- satisfied: true
