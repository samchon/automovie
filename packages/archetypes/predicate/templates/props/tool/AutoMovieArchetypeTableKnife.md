# src/templates/props/tool/AutoMovieArchetypeTableKnife.ts#AutoMovieArchetypeTableKnife.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/tableKnife/declareTableKnifePart.ts#declareTableKnifePart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It selects the authored table-knife model record, composes a turned handle and boxed blade through frame ports, supports a supplied handle under a base-mount slot, and exposes grip, face and tip sites through `Contact`. Lengths, positions and contacts are symbolic `Measure` expressions; Geometry builds the solids and sites, the compiler resolves the model choice and reports invalid inputs. Written cases `src/templates/props/tool/AutoMovieArchetypeTableKnife.test.ts#table knife declares its handle and blade at recorded model mass` and `#table knife selects another model and reports faulty sizes` cover model data, mass, bounds, contacts and faults and are unexecuted here.

- satisfied: true
