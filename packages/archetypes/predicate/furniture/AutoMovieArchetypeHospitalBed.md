# src/furniture/AutoMovieArchetypeHospitalBed.ts#AutoMovieArchetypeHospitalBed.create

## @evidence contracts/development/common.md#meaningful-documentation

Build a hospital bed with four casters, a litter, a mattress and fixed rails. The shared result provides the model on success and null with input findings on refusal.

## @evidence contracts/development/implementation.md#principled-implementation

The model uses the selected catalogue record and free dimensions before building geometry. The same draw places the solids and the named contact frames. Independent authored failures are collected before either is constructed.

## @evidence contracts/development/implementation.md#efficient-algorithms

One admission prepares the dimensions. One builder turns that preparation into its parts and contact sites.
