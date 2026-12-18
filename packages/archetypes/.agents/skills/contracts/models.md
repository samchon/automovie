# Archetype models

## Model compiler boundary

A family or shared base declares only what [The compiler builds every model](../construction/principle.md#owners) allows and builds against the bases that [Write a family](../construction/family.md#find-the-base) names. The Model compiler and shared bases compute every result its call path needs.

## No hidden calculation

No helper on the call path is an old calculation moved into a compiler or internal folder, or renamed to hide one. Every compiler-owned path reached from the family or shared base is a genuine compiler service.
