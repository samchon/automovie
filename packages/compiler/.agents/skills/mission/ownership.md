# Ownership and exclusions

In package instructions, the compiler includes the implementation packages whose queries the SDK installs. Limit `@automovie/compiler` itself to orchestration and reuse.

- Make each service work for every declaration its input type permits.
- Keep query wiring, demand planning and prepared-reader bindings in the SDK.
- Let the SDK manage sessions, the dependency-tracked database, cross-request stores and archive integrity.
- Keep session, store and orchestration workarounds out of implementation packages.

Assign each calculation by what it decides. Even multiplying density by volume to derive mass belongs in Geometry.

| Package | Responsibility |
| --- | --- |
| `@automovie/interface` | Authoring AST, shared data contracts, findings and shared query registration and read types |
| `@automovie/geometry` | Math, shapes, model and space assembly, mass properties and static queries |
| `@automovie/physics` | Continuous clearance, contact mechanics, cord, sheet, particle, fluid and rigid-body laws |
| `@automovie/kinematics` | Rig construction, forward kinematics, motion compilation, staging playback, reuse of motion after edits and motion audits |
| `@automovie/film` | Edit clocks, framing, visibility, lighting, sound mix, loudness and take admission |
| `@automovie/human` | Human figure modeling and anatomical laws |

When a valid declaration cannot play, add the missing general law to its owner. Never substitute an SDK query, table, constant, option or workaround.
