# @automovie/archetypes

Seeded producers of coarse objects for a scene, from props and furniture to buildings, vehicles and animals. Each model names its affordances, such as seats, grips and surfaces, so a motion targets the same geometry the viewer draws.

## Create an object

```ts
import { AutoMovieArchetypeSeat } from "@automovie/archetypes";

const chair = AutoMovieArchetypeSeat.create({ kind: "dining" }, 31);
const seat = chair.affordance("seat").frame;
```

Each producer is an `AutoMovieArchetype<Name>` namespace whose `create(params, seed)` returns an `AutoMovieArchetype` model. The seed draws the dimensions the parameters leave free, so the same parameters and seed give the same model. A parameter out of range throws `AutoMovieArchetypeRefusal`.

| Method | Returns |
| --- | --- |
| `affordance(id)` | A named contact and its frame |
| `site(id, u, v)` | A place on a contact |
| `placed(id, placement)` | A contact's frame in the world |
| `articulate(state)` | The model at the given travels, such as an open door |
| `shapes()` | Colliders for a hand to close on |

## Families

Import a producer from the package root or its family subpath, such as `@automovie/archetypes/furniture`.

| Subpath | Examples |
| --- | --- |
| `props` | `Phone`, `Umbrella`, `Book` |
| `furniture` | `Seat`, `Table`, `Bed` |
| `architecture` | `Door`, `Stairs`, `Elevator` |
| `vehicles` | `Car`, `Bicycle`, `Rowboat` |
| `animals` | `Horse`, `Dog`, `Cat` |
| `weapons` | `Sword`, `Bow`, `Shield` |
| `gym` | `Barbell`, `Trampoline`, `PullUpBar` |
| `sport` | `Racket`, `GolfClub`, `Skateboard` |
| `music` | `Guitar`, `Violin`, `UprightPiano` |
| `nature` | `Tree`, `Rock`, `Tent` |
| `environments` | `Environment`, with buildings, lifts, passages and terrain |

Each example drops the `AutoMovieArchetype` prefix. `environments` is a subpath only. The [object catalogue](https://samchon.github.io/automovie/archetypes/) shows every producer.

`AutoMovieMotionHumanObject` in `@automovie/motions` places a person's actions on these affordances.
