# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A model source becomes an `object` with prop facts. Its placement and asset reference are carried only when stated, and its joints and sites serve as the anchors.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

An absent articulation is written as null, which says that none is stated. Whether the prop stands clear of others is judged by the compiler from the stated placement.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The rooms test asks that each affordance of the model is an anchor under its occurrence, that an unstated articulation stays null, and that a stated placement keeps its clearance free of another prop while the same stand without it is admitted. These tests failed in the last CI run and have not passed since.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The counter stands against the `-z` wall with a service approach in front, and one row repeats a table with a chair beside its front and one beside its back, both turned toward it. The count of tables, the aisle, the room, the areas kept clear and the overrides are the options.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

How many groups fit and where each stands is not asked here; the row states a count and an aisle and the compiler lays it out. The aisle is the author's.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The furnishing tests ask for the counter at the middle of its wall, for each chair's front against its table, for groups past the service approach, and for the count that fits when one table too many is asked. The support test rests every piece of this kit on a terrain pad. These tests failed in the last CI run and have not passed since.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A filing cabinet takes the start of the `-x` wall together with its clear floor, a bookcase takes the start of the `+x` wall, and a row repeats a desk with a chair that faces its front. Desk, chair, filing cabinet and bookcase take the sizes and masses the author gives.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

The clear floor in front of the cabinet is the package's cited 0.76 m by 1.22 m figure, stated as a free space. How far the cabinet moves from the corner to keep it is left to the wall relation.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The rooms test asks that each chair faces its desk with its front at the desk's edge, that no chair stands in the cabinet's clear floor, that cabinet and bookcase meet their walls, and that more desks than fit are refused. These tests failed in the last CI run and have not passed since.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The bed is centred on the `-z` wall with a free space at either long side, the wardrobe starts the `+z` wall, and the chest is the next piece after it. The bed's size, the gap between wardrobe and chest and the pieces' own heights and masses are asked of the author.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

The gap is passed on with a smallest value of 0 for the compiler to refuse a negative one. Free floor beside the bed and in front of the storage are the cited figures of the package, and nothing tests here whether the room holds them.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The rooms test takes a bedroom 0.10 m wider than the bed with both clearances and refuses one 0.10 m narrower, and asks for the head of the bed on its wall, for wardrobe and chest in order and for the stated gap between them. These tests failed in the last CI run and have not passed since.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Every piece keeps the relation its author wrote, against a wall, after another piece, facing one or at a place, and its clearances. A clearance names a side as a person facing the piece sees it, and the declaration names the same face as the piece's own side.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Relations are not resolved here. A clearance names its side, and one without a width asks for the face's length and at least the aisle.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The tests ask for relations and clearances in a mixed room, for a wall piece at its stated elevation, for all four walls met facing inward, and for the refusal of a repeated or empty clearance, a crate in a swing kept clear and an override that names no piece. These tests failed in the last CI run and have not passed since.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

A station is a bench with a dumbbell beside its left and one beside its right, and a row repeats the station. Bench and dumbbell are given by the author in the terms of their own families.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only the number of stations and the aisle are stated for the row. Where a station stands follows in the compiler from the measured boxes.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The rooms test asks for a dumbbell on each side of the bench, both on the floor, and for the refusal of more stations than the room holds. These tests failed in the last CI run and have not passed since.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Refrigerator, counter, range and second counter are one run along the `-z` wall, each declared as the next piece after the one before. Length and height of the counters come from the author, and the range is given the same height as they are.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

The number of cooks selects one of two cited aisles, 1.067 m for one and 1.219 m for two. The aisle is stated as a free space before both counters and the range, and the room is checked against it elsewhere.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The rooms test leaves 1.10 m before the run, which serves one cook and is refused for two at the work aisle, and asks that the top of the range is level with its counters at several seeds. These tests failed in the last CI run and have not passed since.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The sofa is centred on the `-z` wall and the bookcase on the `-x` wall. The coffee table stands before the sofa at `tableGap`, and two armchairs are placed from the sofa across the table, the same gap past it and apart. Each piece takes its author's sizes and masses.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

One gap is repeated in the relations and never added to a measured box. A negative one is refused through the relation's smallest gap of 0.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The tests ask that another seed changes the sofa and the table follows it at the gap, that both table gaps hold and the armchairs stand about the sofa, that the bookcase is centred on its wall, and that an override moves the table alone. These tests failed in the last CI run and have not passed since.

- satisfied: false
